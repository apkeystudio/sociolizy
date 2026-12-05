import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { getCryptomusPaymentInfo } from "@/lib/cryptomus";
import { applyCryptomusDepositUpdate } from "@/lib/cryptomus-deposit-update";
import { sendDepositSuccessEmail } from "@/lib/resend";
import { pusherServer } from "@/lib/pusher";
import {
  checkMobileRateLimits,
  rateLimitResponse,
  NO_STORE_HEADERS,
} from "@/lib/mobile-security";

const PENDING_STATUSES = new Set(["pending", "check", "process", "confirm_check"]);

function parseRawDetails(raw: string | null): {
  address: string | null;
  network: string | null;
  expires_at: string | null;
} {
  if (!raw) return { address: null, network: null, expires_at: null };
  try {
    const parsed = JSON.parse(raw);
    const expiredAt = parsed?.expired_at ?? parsed?.result?.expired_at;
    return {
      address: typeof parsed?.address === "string" ? parsed.address : parsed?.result?.address || null,
      network: typeof parsed?.network === "string" ? parsed.network : parsed?.result?.network || null,
      expires_at: typeof expiredAt === "number" ? new Date(expiredAt * 1000).toISOString() : null,
    };
  } catch {
    return { address: null, network: null, expires_at: null };
  }
}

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

    // Auto-sync with Cryptomus if still in a pending state
    if (PENDING_STATUSES.has(tx.payment_status.toLowerCase())) {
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
            const newStatus = info.status.toLowerCase();
            if (newStatus !== tx.payment_status.toLowerCase()) {
              try {
                const depositFiatAmount = info.paymentAmountUsd || info.amount || Number(tx.amount);
                const result = await applyCryptomusDepositUpdate({
                  transactionId: tx.id,
                  status: newStatus,
                  txid: info.txid ? String(info.txid) : null,
                  cryptoAmount: info.cryptoAmount ?? null,
                  rawResponse: info.raw,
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
      } else if (!pollLimit.unavailable) {
        const res = rateLimitResponse(pollLimit);
        if (res) return res;
      }
    }

    const details = parseRawDetails(tx.raw_response);

    return NextResponse.json(
      {
        success: true,
        data: {
          id: tx.id,
          order_id: tx.order_id,
          amount: Number(tx.amount),
          currency: tx.currency,
          crypto_amount: tx.crypto_amount ? Number(tx.crypto_amount) : null,
          crypto_currency: tx.crypto_currency,
          payment_status: tx.payment_status,
          txid: tx.txid,
          invoice_url: tx.invoice_url,
          address: details.address,
          network: details.network,
          expires_at: details.expires_at,
          create_at: tx.create_at.toISOString(),
          update_at: tx.update_at.toISOString(),
        },
        current_balance: currentBalance,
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
