import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { getCryptomusPaymentInfo } from "@/lib/cryptomus";
import { applyCryptomusDepositUpdate } from "@/lib/cryptomus-deposit-update";
import { sendDepositSuccessEmail } from "@/lib/resend";
import { pusherServer } from "@/lib/pusher";
import {
  BLOCKCHAIN_CONFIRMING_STATUSES,
  buildMobileDepositInvoiceData,
  CANCELABLE_DEPOSIT_STATUSES,
  mergeDepositRawResponse,
  PAID_DEPOSIT_STATUSES,
  PENDING_DEPOSIT_STATUSES,
} from "@/lib/mobile-deposit-validation";
import {
  checkMobileRateLimits,
  rateLimitResponse,
  NO_STORE_HEADERS,
} from "@/lib/mobile-security";

/**
 * GET /api/mobile/v1/deposit/[order_id]
 * Mengambil detail invoice deposit milik pengguna & otomatis menyinkronkan status terbaru dari Cryptomus jika masih pending.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ order_id: string }> }
) {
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

    const { order_id } = await context.params;
    const cleanOrderId = order_id?.trim();
    if (!cleanOrderId || cleanOrderId.length > 64) {
      return NextResponse.json(
        { success: false, message: "order_id tidak valid." },
        { status: 400 }
      );
    }

    let tx = await prisma.cryptomusTransaction.findFirst({
      where: {
        order_id: cleanOrderId,
        user_id: user.id,
      },
    });

    if (!tx) {
      return NextResponse.json(
        { success: false, message: "Transaksi deposit tidak ditemukan." },
        { status: 404 }
      );
    }

    let currentBalance = user.balance;
    let synced = false;

    // Auto-sync with Cryptomus if still in a pending state
    if (PENDING_DEPOSIT_STATUSES.has(tx.payment_status.toLowerCase())) {
      const pollLimit = await checkMobileRateLimits(request, [
        { scope: "mobile-deposit-detail-sync", subject: `${user.uuid}:${cleanOrderId}`, limit: 20, windowSeconds: 60 },
      ]);

      if (pollLimit.allowed) {
        const setting = await prisma.cryptomusSetting.findFirst({ orderBy: { id: "asc" } });
        if (setting?.merchant_id && setting?.payment_key) {
          const info = await getCryptomusPaymentInfo({
            orderId: tx.order_id,
            merchantId: setting.merchant_id,
            paymentKey: setting.payment_key,
          });

          if (info.success && info.status) {
            synced = true;
            const newStatus = info.status.toLowerCase();
            const hasNewTxid = Boolean(info.txid && !tx.txid);
            if (newStatus !== tx.payment_status.toLowerCase() || hasNewTxid) {
              try {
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
                  cryptoAmount:
                    info.cryptoAmount && info.cryptoAmount > 0 ? info.cryptoAmount : undefined,
                  rawResponse: mergedRaw,
                  creditAmount: depositFiatAmount,
                });

                if (result.transaction) tx = result.transaction;
                if (result.user) currentBalance = Number(result.user.balance);

                if (result.credited && user.email) {
                  sendDepositSuccessEmail({
                    email: user.email,
                    username: user.username,
                    orderId: tx.order_id,
                    amount: depositFiatAmount,
                    currency: tx.currency,
                    newBalance: currentBalance,
                    txid: tx.txid,
                  }).catch(() => {});
                }

                const payload = {
                  order_id: tx.order_id,
                  status: tx.payment_status,
                  payment_status: tx.payment_status,
                  amount: Number(tx.amount),
                  currency: tx.currency,
                  txid: tx.txid,
                  username: user.username,
                  new_balance: currentBalance,
                };

                await Promise.allSettled([
                  pusherServer.trigger(`private-member-${user.uuid}`, "deposit-status-updated", payload),
                  pusherServer.trigger("private-admin-notifications", "deposit-status-updated", payload),
                  pusherServer.trigger("private-admin-deposits", "deposit-status-updated", payload),
                  ...(result.credited
                    ? [pusherServer.trigger(`private-member-${user.uuid}`, "balance-updated", { balance: currentBalance })]
                    : []),
                ]);
              } catch (syncErr) {
                console.warn("[Mobile Deposit] Auto-sync skipped:", syncErr);
              }
            }
          }
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: await buildMobileDepositInvoiceData(tx),
        current_balance: currentBalance,
        synced,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/mobile/v1/deposit/[order_id] error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memuat detail transaksi deposit." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/mobile/v1/deposit/[order_id]
 * Membatalkan invoice deposit yang masih belum dibayar (status pending/check) dari halaman aplikasi.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ order_id: string }> }
) {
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

    const cancelLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-deposit-cancel", subject: user.uuid, limit: 20, windowSeconds: 300 },
    ]);
    const cancelLimitRes = rateLimitResponse(cancelLimit);
    if (cancelLimitRes) return cancelLimitRes;

    const { order_id } = await context.params;
    const cleanOrderId = order_id?.trim();
    if (!cleanOrderId || cleanOrderId.length > 64) {
      return NextResponse.json(
        { success: false, message: "order_id tidak valid." },
        { status: 400 }
      );
    }

    const tx = await prisma.cryptomusTransaction.findFirst({
      where: {
        order_id: cleanOrderId,
        user_id: user.id,
      },
    });

    if (!tx) {
      return NextResponse.json(
        { success: false, message: "Transaksi deposit tidak ditemukan." },
        { status: 404 }
      );
    }

    const statusLower = tx.payment_status.toLowerCase();
    if (PAID_DEPOSIT_STATUSES.has(statusLower) || BLOCKCHAIN_CONFIRMING_STATUSES.has(statusLower)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Transaksi yang sudah dibayar atau sedang dikonfirmasi blockchain tidak dapat dibatalkan.",
        },
        { status: 409 }
      );
    }

    if (!CANCELABLE_DEPOSIT_STATUSES.has(statusLower)) {
      return NextResponse.json(
        {
          success: true,
          message: `Invoice deposit ${tx.order_id} sudah berada pada status akhir (${tx.payment_status}).`,
          data: await buildMobileDepositInvoiceData(tx),
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const result = await applyCryptomusDepositUpdate({
      transactionId: tx.id,
      status: "cancel",
    });

    const updatedTx = result.transaction || tx;

    try {
      const payload = {
        order_id: updatedTx.order_id,
        status: updatedTx.payment_status,
        payment_status: updatedTx.payment_status,
        amount: Number(updatedTx.amount),
        currency: updatedTx.currency,
        txid: updatedTx.txid,
        username: user.username,
        new_balance: user.balance,
      };

      await Promise.allSettled([
        pusherServer.trigger(`private-member-${user.uuid}`, "deposit-status-updated", payload),
        pusherServer.trigger("private-admin-notifications", "deposit-status-updated", payload),
        pusherServer.trigger("private-admin-deposits", "deposit-status-updated", payload),
      ]);
    } catch (pErr) {
      console.warn("[Pusher] Mobile deposit cancel broadcast error:", pErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Invoice deposit ${updatedTx.order_id} berhasil dibatalkan.`,
        data: await buildMobileDepositInvoiceData(updatedTx),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("DELETE /api/mobile/v1/deposit/[order_id] error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal membatalkan invoice deposit." },
      { status: 500 }
    );
  }
}
