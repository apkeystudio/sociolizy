import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";
import { pusherServer } from "@/lib/pusher";
import { getCryptomusPaymentInfo } from "@/lib/cryptomus";
import { sendDepositSuccessEmail } from "@/lib/resend";
import { applyCryptomusDepositUpdate } from "@/lib/cryptomus-deposit-update";

export async function POST(request: Request) {
  await connection();

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("user_session")?.value;
    const session = await verifySessionToken(token);

    if (!session?.uuid) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { order_id } = body;

    if (!order_id) {
      return NextResponse.json(
        { success: false, message: "order_id wajib disertakan." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { uuid: session.uuid },
      select: { id: true, uuid: true, username: true, email: true, balance: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    const tx = await prisma.cryptomusTransaction.findUnique({
      where: { order_id },
    });

    if (!tx || tx.user_id !== user.id) {
      return NextResponse.json(
        { success: false, message: "Transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    // If transaction is already paid, return current status
    if (tx.payment_status === "paid" || tx.payment_status === "paid_over") {
      return NextResponse.json({
        success: true,
        data: {
          order_id: tx.order_id,
          payment_status: tx.payment_status,
          txid: tx.txid,
          balance: Number(user.balance),
        },
      });
    }

    const setting = await prisma.cryptomusSetting.findFirst({
      orderBy: { id: "asc" },
    });

    if (!setting?.merchant_id || !setting?.payment_key) {
      return NextResponse.json(
        { success: false, message: "Cryptomus API key belum dikonfigurasi." },
        { status: 400 }
      );
    }

    const info = await getCryptomusPaymentInfo({
      orderId: tx.order_id,
      merchantId: setting.merchant_id,
      paymentKey: setting.payment_key,
    });

    if (!info.success || !info.status) {
      return NextResponse.json({
        success: false,
        message: info.error || "Gagal mengambil status dari Cryptomus.",
      });
    }

    const newStatus = info.status.toLowerCase();
    const depositFiatAmount = info.amount ?? Number(tx.amount);
    const result = await applyCryptomusDepositUpdate({
      transactionId: tx.id,
      status: newStatus,
      txid: info.txid ? String(info.txid) : null,
      cryptoAmount: info.cryptoAmount,
      rawResponse: info.raw,
      creditAmount: depositFiatAmount,
    });
    const isCreditedNow = result.credited;
    const newBalance = result.user ? Number(result.user.balance) : Number(user.balance);
    const actualStatus = result.transaction?.payment_status || newStatus;

    // Send Deposit Success Email via Resend if just credited
    if (isCreditedNow && user.email) {
      try {
        await sendDepositSuccessEmail({
          email: user.email,
          username: user.username,
          orderId: tx.order_id,
          amount: depositFiatAmount,
          currency: tx.currency,
          newBalance,
          txid: info.txid ? String(info.txid) : tx.txid,
        });
      } catch (emailErr) {
        console.warn("[Resend] Failed to send deposit sync email:", emailErr);
      }
    }

    // Trigger Pusher broadcast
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

      await pusherServer.trigger(`private-member-${user.uuid}`, "deposit-status-updated", payload);
      await pusherServer.trigger("private-admin-notifications", "deposit-status-updated", payload);
      await pusherServer.trigger("private-admin-deposits", "deposit-status-updated", payload);

      if (newBalance !== Number(user.balance)) {
        await pusherServer.trigger(`private-member-${user.uuid}`, "balance-updated", {
          balance: newBalance,
        });
      }
    } catch (pErr) {
      console.warn("[Pusher] Sync broadcast error:", pErr);
    }

    return NextResponse.json({
      success: true,
      data: {
        order_id: tx.order_id,
        payment_status: actualStatus,
        txid: info.txid || tx.txid,
        balance: newBalance,
      },
    });
  } catch (err: any) {
    console.error("POST /api/member/payment/cryptomus/sync error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

