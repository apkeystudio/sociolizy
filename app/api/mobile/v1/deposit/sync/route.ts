import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { getCryptomusPaymentInfo } from "@/lib/cryptomus";
import { applyCryptomusDepositUpdate } from "@/lib/cryptomus-deposit-update";
import {
  buildMobileDepositInvoiceData,
  mergeDepositRawResponse,
} from "@/lib/mobile-deposit-validation";
import { sendDepositSuccessEmail } from "@/lib/resend";
import { pusherServer } from "@/lib/pusher";
import {
  checkMobileRateLimits,
  rateLimitResponse,
  readBoundedJson,
  NO_STORE_HEADERS,
} from "@/lib/mobile-security";

/**
 * POST /api/mobile/v1/deposit/sync
 * Sinkronisasi manual / pull-to-refresh status pembayaran deposit dari Cryptomus API.
 */
export async function POST(request: Request) {
  await connection();

  try {
    const auth = await authenticateMobileUser(request);
    if (!auth.valid) {
      return auth.errorResponse!;
    }

    const { user } = auth;
    if (!user) {
      return NextResponse.json({ success: false, message: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const syncLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-deposit-sync", subject: user.uuid, limit: 20, windowSeconds: 60 },
    ]);
    const syncLimitRes = rateLimitResponse(syncLimit);
    if (syncLimitRes) return syncLimitRes;

    const parsed = await readBoundedJson<{ order_id?: unknown }>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.status === 413 ? "Ukuran permintaan terlalu besar." : "Format JSON tidak valid.",
        },
        { status: parsed.status }
      );
    }

    const orderIdRaw = parsed.value.order_id;
    if (typeof orderIdRaw !== "string" || !orderIdRaw.trim() || orderIdRaw.trim().length > 64) {
      return NextResponse.json(
        { success: false, message: "order_id wajib disertakan dan valid." },
        { status: 400 }
      );
    }

    const cleanOrderId = orderIdRaw.trim();
    const tx = await prisma.cryptomusTransaction.findFirst({
      where: {
        order_id: cleanOrderId,
        user_id: user.id,
      },
    });

    if (!tx) {
      return NextResponse.json(
        { success: false, message: "Transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    const currentStatus = tx.payment_status.toLowerCase();
    if (currentStatus === "paid" || currentStatus === "paid_over") {
      return NextResponse.json(
        {
          success: true,
          data: {
            ...(await buildMobileDepositInvoiceData(tx)),
            balance: user.balance,
            credited_now: false,
          },
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const setting = await prisma.cryptomusSetting.findFirst({
      orderBy: { id: "asc" },
    });

    if (!setting?.merchant_id || !setting?.payment_key) {
      return NextResponse.json(
        { success: false, message: "Cryptomus API key belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const info = await getCryptomusPaymentInfo({
      orderId: tx.order_id,
      merchantId: setting.merchant_id,
      paymentKey: setting.payment_key,
    });

    if (!info.success || !info.status) {
      return NextResponse.json(
        { success: false, message: info.error || "Gagal mengambil status dari Cryptomus." },
        { status: 502 }
      );
    }

    const newStatus = info.status.toLowerCase();
    const depositFiatAmount =
      info.paymentAmountUsd && info.paymentAmountUsd > 0
        ? info.paymentAmountUsd
        : info.amount && info.amount > 0
        ? info.amount
        : Number(tx.amount);
    const mergedRaw = mergeDepositRawResponse(tx.raw_response, info.raw);

    const result = await applyCryptomusDepositUpdate({
      transactionId: tx.id,
      status: newStatus,
      txid: info.txid ? String(info.txid) : null,
      cryptoAmount: info.cryptoAmount && info.cryptoAmount > 0 ? info.cryptoAmount : undefined,
      rawResponse: mergedRaw,
      creditAmount: depositFiatAmount,
    });

    const latestTx = result.transaction || tx;
    const newBalance = result.user ? Number(result.user.balance) : user.balance;
    const actualStatus = latestTx.payment_status || newStatus;

    if (result.credited && user.email) {
      sendDepositSuccessEmail({
        email: user.email,
        username: user.username,
        orderId: tx.order_id,
        amount: depositFiatAmount,
        currency: tx.currency,
        newBalance,
        txid: info.txid ? String(info.txid) : tx.txid,
      }).catch((err) => console.warn("[Resend] Mobile deposit sync email error:", err));
    }

    try {
      const payload = {
        order_id: tx.order_id,
        status: actualStatus,
        payment_status: actualStatus,
        amount: Number(tx.amount),
        currency: tx.currency,
        txid: info.txid ? String(info.txid) : tx.txid,
        username: user.username,
        new_balance: newBalance,
      };

      await Promise.allSettled([
        pusherServer.trigger(`private-member-${user.uuid}`, "deposit-status-updated", payload),
        pusherServer.trigger("private-admin-notifications", "deposit-status-updated", payload),
        pusherServer.trigger("private-admin-deposits", "deposit-status-updated", payload),
        ...(result.credited
          ? [pusherServer.trigger(`private-member-${user.uuid}`, "balance-updated", { balance: newBalance })]
          : []),
      ]);
    } catch (pErr) {
      console.warn("[Pusher] Mobile deposit sync broadcast error:", pErr);
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...(await buildMobileDepositInvoiceData(latestTx)),
          balance: newBalance,
          credited_now: result.credited,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("POST /api/mobile/v1/deposit/sync error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menyinkronkan status deposit." },
      { status: 500 }
    );
  }
}
