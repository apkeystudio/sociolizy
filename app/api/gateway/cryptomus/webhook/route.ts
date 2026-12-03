import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCryptomusCredentials,
  verifyCryptomusSignature,
  checkAndTriggerAutoWithdraw,
  dispatchMerchantWebhook,
} from "@/lib/merchant-gateway";

export async function POST(req: NextRequest) {
  try {
    const creds = await getCryptomusCredentials();
    if (!creds.paymentKey) {
      return NextResponse.json({ state: 1, message: "Gateway not configured" }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ state: 1, message: "Invalid payload" }, { status: 400 });
    }

    // Verify signature
    const isValid = verifyCryptomusSignature(body, creds.paymentKey);
    if (!isValid) {
      console.warn("Invalid Cryptomus webhook signature:", body.sign);
      return NextResponse.json({ state: 1, message: "Invalid signature" }, { status: 400 });
    }

    const {
      order_id,
      status: paymentStatus,
      txid,
      payer_amount,
      payer_currency,
      network,
    } = body;

    if (!order_id) {
      return NextResponse.json({ state: 0 });
    }

    // Find the merchant transaction
    const tx = await prisma.merchantTransaction.findFirst({
      where: {
        OR: [{ uuid: order_id }, { cryptomusOrderId: order_id }],
      },
      include: {
        merchant: true,
      },
    });

    if (!tx) {
      // Might be a regular user deposit rather than a merchant payment
      return NextResponse.json({ state: 0, message: "Not a merchant transaction" });
    }

    // Determine final status
    const normalizedStatus = typeof paymentStatus === "string" ? paymentStatus.trim().toLowerCase() : "";
    const isPaid = normalizedStatus === "paid" || normalizedStatus === "paid_over";
    const isFailed = ["cancel", "system_fail", "fail", "expired"].includes(normalizedStatus);

    if (isPaid) {
      const callbackAmount = Number(body.amount);
      const invoiceAmount = Number(tx.amountUsd);
      if (!Number.isFinite(callbackAmount) || Math.abs(callbackAmount - invoiceAmount) > 0.0001) {
        return NextResponse.json({ state: 1, message: "Invoice amount mismatch" }, { status: 400 });
      }

      const creditedTransaction = await prisma.$transaction(async (db) => {
        const changed = await db.merchantTransaction.updateMany({
          where: { id: tx.id, paymentStatus: "PENDING" },
          data: {
            paymentStatus: "PAID",
            paidAt: new Date(),
            txid: txid || tx.txid,
            cryptoAmount: payer_amount ? parseFloat(payer_amount) : tx.cryptoAmount,
            cryptoCurrency: payer_currency || tx.cryptoCurrency,
            cryptoNetwork: network || tx.cryptoNetwork,
            rawPayload: JSON.stringify(body),
          },
        });
        if (changed.count !== 1) return null;

        await db.merchantWallet.upsert({
          where: { userId: tx.merchant.userId },
          create: {
            userId: tx.merchant.userId,
            balance: tx.netAmountUsd,
            totalEarned: tx.netAmountUsd,
          },
          update: {
            balance: { increment: tx.netAmountUsd },
            totalEarned: { increment: tx.netAmountUsd },
          },
        });
        return db.merchantTransaction.findUniqueOrThrow({ where: { id: tx.id } });
      });

      if (!creditedTransaction) return NextResponse.json({ state: 0 });

      // 3. Dispatch webhook to Merchant Website
      dispatchMerchantWebhook(creditedTransaction.id).catch((err) =>
        console.error("Merchant webhook dispatch error:", err)
      );

      // 4. Check & trigger Auto Withdrawal
      checkAndTriggerAutoWithdraw(tx.merchant.userId).catch((err) =>
        console.error("Auto-withdraw error:", err)
      );
    } else if (isFailed && tx.paymentStatus === "PENDING") {
      await prisma.merchantTransaction.updateMany({
        where: { id: tx.id, paymentStatus: "PENDING" },
        data: {
          paymentStatus: "FAILED",
          rawPayload: JSON.stringify(body),
        },
      });
    }

    return NextResponse.json({ state: 0 });
  } catch (err: any) {
    console.error("Cryptomus webhook handling error:", err);
    return NextResponse.json({ state: 1, message: err?.message || "Internal error" }, { status: 500 });
  }
}

