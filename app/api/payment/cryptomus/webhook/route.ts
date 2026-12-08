import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher";
import { verifyCryptomusWebhookSignature } from "@/lib/cryptomus";
import { sendDepositSuccessEmail } from "@/lib/resend";
import { applyCryptomusDepositUpdate } from "@/lib/cryptomus-deposit-update";
import { readBoundedJson } from "@/lib/mobile-security";

const ACCEPTED_STATUSES = new Set([
  "check",
  "confirm_check",
  "process",
  "paid",
  "paid_over",
  "wrong_amount",
  "cancel",
  "system_fail",
  "fail",
  "expired",
]);

export async function POST(request: Request) {
  try {
    const parsed = await readBoundedJson<Record<string, unknown>>(request, 32 * 1024);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.status === 413 ? "Payload too large" : "Invalid payload" },
        { status: parsed.status }
      );
    }
    const body = parsed.value;

    const setting = await prisma.cryptomusSetting.findFirst({ orderBy: { id: "asc" } });
    if (!setting?.payment_key) {
      console.error("[Cryptomus Webhook] Rejected callback: payment key is not configured");
      return NextResponse.json({ success: false, message: "Webhook verification is not configured" }, { status: 503 });
    }
    if (!verifyCryptomusWebhookSignature(body, setting.payment_key)) {
      console.warn("[Cryptomus Webhook] Invalid or missing signature rejected");
      return NextResponse.json({ success: false, message: "Invalid signature" }, { status: 401 });
    }

    const orderId = typeof body.order_id === "string" ? body.order_id : "";
    const status = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
    if (!orderId || !status || !ACCEPTED_STATUSES.has(status)) {
      return NextResponse.json({ success: false, message: "Invalid order_id or payment status" }, { status: 400 });
    }

    const tx = await prisma.cryptomusTransaction.findUnique({ where: { order_id: orderId } });
    if (!tx) {
      return NextResponse.json({ success: false, message: "Transaction not found" }, { status: 404 });
    }

    // Use the gateway's authenticated settled amount when supplied. A missing
    // settled amount falls back to the amount stored with our invoice.
    const invoiceAmount = Number(tx.amount);
    const callbackInvoiceAmount = body.amount == null ? invoiceAmount : Number(body.amount);
    if (!Number.isFinite(callbackInvoiceAmount) || Math.abs(callbackInvoiceAmount - invoiceAmount) > 0.0001) {
      return NextResponse.json({ success: false, message: "Invoice amount mismatch" }, { status: 400 });
    }
    const parsedAmount = body.payment_amount_usd == null
      ? invoiceAmount
      : Number(body.payment_amount_usd);
    if ((status === "paid" || status === "paid_over") && (!Number.isFinite(parsedAmount) || parsedAmount <= 0)) {
      return NextResponse.json({ success: false, message: "Invalid paid amount" }, { status: 400 });
    }

    const result = await applyCryptomusDepositUpdate({
      transactionId: tx.id,
      status,
      txid: typeof body.txid === "string" ? body.txid : null,
      cryptoAmount: body.payment_amount == null ? null : String(body.payment_amount),
      cryptoCurrency: typeof body.payer_currency === "string" ? body.payer_currency : null,
      rawResponse: body,
      creditAmount: parsedAmount,
    });

    const updatedTx = result.transaction;
    const user = result.user;
    if (!updatedTx) {
      return NextResponse.json({ success: false, message: "Transaction not found" }, { status: 404 });
    }

    const newBalance = user ? Number(user.balance) : null;
    const creditedAmount = parsedAmount;

    if (result.credited && user?.email) {
      try {
        await sendDepositSuccessEmail({
          email: user.email,
          username: user.username,
          orderId: updatedTx.order_id,
          amount: creditedAmount,
          currency: updatedTx.currency,
          newBalance: newBalance || 0,
          txid: typeof body.txid === "string" ? body.txid : updatedTx.txid,
        });
      } catch (error) {
        console.warn("[Resend] Failed to send deposit webhook email:", error);
      }
    }

    try {
      const payload = {
        order_id: updatedTx.order_id,
        status: updatedTx.payment_status,
        payment_status: updatedTx.payment_status,
        amount: Number(updatedTx.amount),
        currency: updatedTx.currency,
        txid: updatedTx.txid,
        username: user?.username || "",
        new_balance: newBalance,
      };
      await pusherServer.trigger("private-admin-notifications", "deposit-status-updated", payload);
      await pusherServer.trigger("private-admin-deposits", "deposit-status-updated", payload);
      if (user) {
        await pusherServer.trigger(`private-member-${user.uuid}`, "deposit-status-updated", payload);
        await pusherServer.trigger(`private-member-${user.uuid}`, "balance-updated", { balance: newBalance });
      }
    } catch (error) {
      console.warn("[Pusher] Failed to broadcast webhook deposit update:", error);
    }

    return NextResponse.json({ success: true, message: "Webhook processed" });
  } catch (error) {
    console.error("Cryptomus Webhook Error:", error);
    return NextResponse.json({ success: false, message: "Internal Error" }, { status: 500 });
  }
}
