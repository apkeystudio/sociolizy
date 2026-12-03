import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ uuid: string }> }
) {
  try {
    const { uuid } = await params;
    const tx = await prisma.merchantTransaction.findUnique({
      where: { uuid },
      include: {
        website: true,
        merchant: true,
      },
    });

    if (!tx) {
      return NextResponse.json(
        { success: false, message: "Invoice not found." },
        { status: 404 }
      );
    }

    const isExpired = tx.expiresAt && new Date() > tx.expiresAt && tx.paymentStatus === "PENDING";
    let status = tx.paymentStatus;

    if (isExpired && tx.paymentStatus === "PENDING") {
      const changed = await prisma.merchantTransaction.updateMany({
        where: { id: tx.id, paymentStatus: "PENDING" },
        data: { paymentStatus: "EXPIRED" },
      });
      if (changed.count === 1) {
        status = "EXPIRED";
      } else {
        const current = await prisma.merchantTransaction.findUnique({
          where: { id: tx.id },
          select: { paymentStatus: true },
        });
        if (current) {
          status = current.paymentStatus;
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        status,
        txid: tx.txid,
        paidAt: tx.paidAt,
        returnUrl: tx.returnUrl || tx.website?.returnUrl,
        cryptoAmount: tx.cryptoAmount ? Number(tx.cryptoAmount) : null,
        cryptoCurrency: tx.cryptoCurrency,
        cryptoNetwork: tx.cryptoNetwork,
        payAddress: tx.payAddress,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Internal error" },
      { status: 500 }
    );
  }
}

