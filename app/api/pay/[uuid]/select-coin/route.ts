import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createCryptomusDirectPayment,
  generateQrDataUrl,
  getMerchantGatewaySettings,
  DEFAULT_SUPPORTED_COINS,
} from "@/lib/merchant-gateway";
import {
  canReuseMerchantPaymentSelection,
  isMerchantPaymentExpired,
  isUsableMerchantPaymentResult,
} from "@/lib/security-helpers";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ uuid: string }> }
) {
  try {
    const { uuid } = await params;
    const body = await req.json().catch(() => ({}));
    const { coin, network } = body;

    if (!coin || !network) {
      return NextResponse.json(
        { success: false, message: "Coin and network must be specified." },
        { status: 400 }
      );
    }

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

    if (tx.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        data: {
          status: "PAID",
          paidAt: tx.paidAt,
          returnUrl: tx.returnUrl || tx.website?.returnUrl,
        },
      });
    }

    // Check if expired
    if (tx.expiresAt && new Date() > tx.expiresAt) {
      return NextResponse.json(
        { success: false, message: "This invoice has expired." },
        { status: 410 }
      );
    }

    const requestedPair = `${String(coin).trim().toUpperCase()}_${String(network).trim().toUpperCase()}`;
    const merchantAllowed = Array.isArray(tx.merchant?.allowedCoins)
      ? tx.merchant.allowedCoins.map((value) => String(value).trim().toUpperCase())
      : [];
    const globalSetting = await getMerchantGatewaySettings();
    const globalAllowed = Array.isArray(globalSetting?.allowedCoins)
      ? globalSetting.allowedCoins.map((value) => String(value).trim().toUpperCase())
      : DEFAULT_SUPPORTED_COINS.map((value) => `${value.symbol}_${value.network}`.toUpperCase());
    if (!merchantAllowed.includes(requestedPair) || !globalAllowed.includes(requestedPair)) {
      return NextResponse.json(
        { success: false, message: "This payment coin/network is not enabled." },
        { status: 400 }
      );
    }

    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL;
    if (!appBaseUrl || new URL(appBaseUrl).protocol !== "https:") {
      return NextResponse.json(
        { success: false, message: "Payment callback base URL is not configured." },
        { status: 503 }
      );
    }

    const internalWebhook = `${appBaseUrl}/api/gateway/cryptomus/webhook`;

    const selection = await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${tx.uuid}))`;

      const lockedTx = await db.merchantTransaction.findUnique({
        where: { id: tx.id },
      });
      if (!lockedTx) return null;

      if (lockedTx.paymentStatus === "PAID") {
        return { reused: true as const, blocked: false as const, transaction: lockedTx };
      }
      if (lockedTx.paymentStatus !== "PENDING") {
        return { reused: false as const, blocked: true as const, transaction: lockedTx };
      }
      if (isMerchantPaymentExpired(lockedTx.expiresAt)) {
        await db.merchantTransaction.updateMany({
          where: { id: lockedTx.id, paymentStatus: "PENDING" },
          data: { paymentStatus: "EXPIRED" },
        });
        const expired = await db.merchantTransaction.findUnique({ where: { id: lockedTx.id } });
        return expired
          ? { reused: false as const, blocked: true as const, transaction: expired }
          : null;
      }

      if (
        canReuseMerchantPaymentSelection(lockedTx, String(coin), String(network))
      ) {
        return { reused: true as const, blocked: false as const, transaction: lockedTx };
      }

      const directResult = await createCryptomusDirectPayment({
        amountUsd: Number(lockedTx.amountUsd),
        orderId: lockedTx.uuid,
        cryptoCurrency: coin,
        cryptoNetwork: network,
        callbackUrl: internalWebhook,
        returnUrl: lockedTx.returnUrl || tx.website?.returnUrl || undefined,
      });
      if (!isUsableMerchantPaymentResult(directResult)) {
        throw new Error("Payment provider did not return an address and order identifier.");
      }

      const changed = await db.merchantTransaction.updateMany({
        where: { id: lockedTx.id, paymentStatus: "PENDING" },
        data: {
          cryptoCurrency: directResult.cryptoCurrency,
          cryptoNetwork: directResult.cryptoNetwork,
          cryptoAmount: directResult.cryptoAmount,
          payAddress: directResult.payAddress,
          cryptomusOrderId: directResult.cryptomusOrderId,
        },
      });
      if (changed.count !== 1) {
        const current = await db.merchantTransaction.findUnique({ where: { id: lockedTx.id } });
        return current
          ? { reused: false as const, blocked: true as const, transaction: current }
          : null;
      }

      const updated = await db.merchantTransaction.findUniqueOrThrow({ where: { id: lockedTx.id } });
      return { reused: false as const, blocked: false as const, transaction: updated };
    }, { timeout: 30_000 });

    if (!selection) {
      return NextResponse.json(
        { success: false, message: "Invoice not found." },
        { status: 404 }
      );
    }
    if (selection.blocked) {
      return NextResponse.json(
        {
          success: false,
          message: "This invoice is no longer available for payment.",
          status: selection.transaction.paymentStatus,
        },
        { status: 409 }
      );
    }

    const updated = selection.transaction;
    const qrText = updated.payAddress ? `${updated.payAddress}` : "";
    const qrCodeUrl = qrText ? await generateQrDataUrl(qrText) : "";

    return NextResponse.json({
      success: true,
      data: {
        invoiceId: updated.uuid,
        orderId: updated.orderId,
        amountUsd: Number(updated.amountUsd),
        cryptoCurrency: updated.cryptoCurrency,
        cryptoNetwork: updated.cryptoNetwork,
        cryptoAmount: Number(updated.cryptoAmount),
        payAddress: updated.payAddress,
        qrCodeUrl,
        expiresAt: updated.expiresAt,
        status: updated.paymentStatus,
      },
    });
  } catch (err: any) {
    console.error("Select coin error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to generate crypto payment address" },
      { status: 500 }
    );
  }
}

