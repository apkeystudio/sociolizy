import crypto from "node:crypto";
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { createCryptomusInvoice } from "@/lib/cryptomus";
import { isSupportedDepositPair, SUPPORTED_DEPOSIT_COINS } from "@/lib/mobile-deposit-validation";
import { pusherServer } from "@/lib/pusher";
import { traceMobileApi, extractClientIp } from "@/lib/trace-logger";
import {
  checkMobileRateLimits,
  rateLimitResponse,
  readBoundedJson,
  NO_STORE_HEADERS,
} from "@/lib/mobile-security";

function generateDepositOrderId(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomInt(100000, 999999);
  return `DEP-${dateStr}-${rand}`;
}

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
 * GET /api/mobile/v1/deposit
 * Mengambil konfigurasi deposit Cryptomus, daftar koin/jaringan, saldo user, dan invoice pending (24 jam terakhir).
 */
export async function GET(request: Request) {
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

    const setting = await prisma.cryptomusSetting.findFirst({
      orderBy: { id: "asc" },
    });

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const pendingInvoices = await prisma.cryptomusTransaction.findMany({
      where: {
        user_id: user.id,
        payment_status: { in: ["pending", "check", "process", "confirm_check"] },
        create_at: { gte: oneDayAgo },
      },
      orderBy: { create_at: "desc" },
      take: 10,
      select: {
        id: true,
        order_id: true,
        amount: true,
        currency: true,
        crypto_amount: true,
        crypto_currency: true,
        payment_status: true,
        invoice_url: true,
        raw_response: true,
        create_at: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          user: {
            username: user.username,
            balance: user.balance,
          },
          setting: {
            min_deposit: Number(setting?.min_deposit || 5),
            max_deposit: Number(setting?.max_deposit || 5000),
            fee_percent: Number(setting?.fee_percent || 0),
            currency: setting?.currency || "USD",
            rate_usd: Number(setting?.rate_usd || 1),
            is_active: setting?.is_active ?? false,
            is_test_mode: setting?.is_test_mode ?? false,
            has_credentials: Boolean(setting?.merchant_id && setting?.payment_key),
          },
          supported_coins: SUPPORTED_DEPOSIT_COINS,
          pending_invoices: pendingInvoices.map((inv) => {
            const details = parseRawDetails(inv.raw_response);
            return {
              id: inv.id,
              order_id: inv.order_id,
              amount: Number(inv.amount),
              currency: inv.currency,
              crypto_amount: inv.crypto_amount ? Number(inv.crypto_amount) : null,
              crypto_currency: inv.crypto_currency,
              payment_status: inv.payment_status,
              invoice_url: inv.invoice_url,
              address: details.address,
              network: details.network,
              expires_at: details.expires_at,
              create_at: inv.create_at.toISOString(),
            };
          }),
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/mobile/v1/deposit error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memuat informasi gateway deposit." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mobile/v1/deposit
 * Membuat invoice deposit baru secara otomatis melalui Cryptomus.
 */
export async function POST(request: Request) {
  await connection();
  const startTime = Date.now();
  const ip = extractClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const auth = await authenticateMobileUser(request);
    if (!auth.valid) {
      return auth.errorResponse!;
    }

    const { user } = auth;
    if (!user) {
      return NextResponse.json({ success: false, message: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const depositLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-deposit-create", subject: user.uuid, limit: 10, windowSeconds: 300 },
    ]);
    const depositLimitRes = rateLimitResponse(depositLimit);
    if (depositLimitRes) return depositLimitRes;

    const parsed = await readBoundedJson<{
      amount?: unknown;
      currency?: unknown;
      to_currency?: unknown;
      network?: unknown;
    }>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.status === 413 ? "Ukuran permintaan terlalu besar." : "Format JSON tidak valid.",
        },
        { status: parsed.status }
      );
    }

    const { amount, currency = "USD", to_currency = "USDT", network = "tron" } = parsed.value;

    const depositCurrency = typeof currency === "string" ? currency.trim().toUpperCase() : "";
    if (depositCurrency !== "USD") {
      return NextResponse.json(
        { success: false, message: "Deposit hanya mendukung saldo USD." },
        { status: 400 }
      );
    }

    const rawAmount = typeof amount === "number" || typeof amount === "string" ? Number(amount) : NaN;
    const depositAmount = Number.isFinite(rawAmount) ? Number(rawAmount.toFixed(2)) : NaN;
    if (!Number.isFinite(depositAmount) || depositAmount <= 0) {
      return NextResponse.json(
        { success: false, message: "Jumlah deposit harus berupa angka positif." },
        { status: 400 }
      );
    }

    const resolvedCryptoCurrency =
      typeof to_currency === "string" ? to_currency.trim().toUpperCase() : "USDT";
    if (!/^[A-Z0-9]{2,10}$/.test(resolvedCryptoCurrency)) {
      return NextResponse.json(
        { success: false, message: "Kode mata uang kripto tidak valid." },
        { status: 400 }
      );
    }

    const resolvedNetwork = typeof network === "string" ? network.trim().toLowerCase() : "tron";
    if (resolvedNetwork && !/^[a-z0-9_-]{2,20}$/.test(resolvedNetwork)) {
      return NextResponse.json(
        { success: false, message: "Jaringan kripto tidak valid." },
        { status: 400 }
      );
    }

    if (!isSupportedDepositPair(resolvedCryptoCurrency, resolvedNetwork)) {
      return NextResponse.json(
        { success: false, message: "Kombinasi mata uang kripto dan jaringan tidak didukung." },
        { status: 400 }
      );
    }

    const setting = await prisma.cryptomusSetting.findFirst({
      orderBy: { id: "asc" },
    });

    if (!setting?.is_active) {
      return NextResponse.json(
        { success: false, message: "Metode deposit Cryptomus sedang tidak aktif." },
        { status: 503 }
      );
    }

    if (!setting?.merchant_id || !setting?.payment_key) {
      return NextResponse.json(
        { success: false, message: "Cryptomus gateway belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const minDeposit = Number(setting.min_deposit || 5);
    const maxDeposit = Number(setting.max_deposit || 5000);

    if (depositAmount < minDeposit) {
      return NextResponse.json(
        { success: false, message: `Deposit minimum adalah $${minDeposit.toFixed(2)}.` },
        { status: 400 }
      );
    }

    if (depositAmount > maxDeposit) {
      return NextResponse.json(
        { success: false, message: `Deposit maksimum adalah $${maxDeposit.toFixed(2)}.` },
        { status: 400 }
      );
    }

    const appUrlEnv = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
    let origin = "";
    try {
      if (appUrlEnv) {
        const parsedUrl = new URL(appUrlEnv);
        if (parsedUrl.protocol === "https:") {
          origin = parsedUrl.origin;
        }
      }
    } catch {
      origin = "";
    }

    if (!origin) {
      return NextResponse.json(
        { success: false, message: "URL aplikasi HTTPS belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const configuredWebhook = setting.webhook_url?.trim();
    const urlCallback = configuredWebhook?.startsWith("https://")
      ? configuredWebhook
      : configuredWebhook?.startsWith("/")
      ? `${origin}${configuredWebhook}`
      : `${origin}/api/payment/cryptomus/webhook`;

    const orderId = generateDepositOrderId();
    const urlReturn = `${origin}/member/history/deposit/${orderId}`;

    const cryptomusResult = await createCryptomusInvoice({
      amount: depositAmount,
      currency: depositCurrency,
      to_currency: resolvedCryptoCurrency,
      network: resolvedNetwork || undefined,
      orderId,
      merchantId: setting.merchant_id,
      paymentKey: setting.payment_key,
      urlCallback,
      urlReturn,
      isTestMode: setting.is_test_mode,
    });

    if (!cryptomusResult.success || !cryptomusResult.invoiceUrl) {
      console.error("[Mobile Deposit] Cryptomus invoice creation error:", cryptomusResult.error);
      traceMobileApi({
        action: "MOBILE_DEPOSIT_CREATE",
        status: "FAILED",
        status_code: 502,
        user_id: user.id,
        username: user.username,
        ip,
        user_agent: userAgent,
        endpoint: "/api/mobile/v1/deposit",
        method: "POST",
        error_message: cryptomusResult.error || "Cryptomus gateway error",
        latency_ms: Date.now() - startTime,
      });

      return NextResponse.json(
        { success: false, message: cryptomusResult.error || "Cryptomus gagal membuat invoice." },
        { status: 502 }
      );
    }

    const resolvedAddress = cryptomusResult.address || null;
    const finalNetwork = cryptomusResult.network || resolvedNetwork;
    const resolvedCryptoAmount = cryptomusResult.cryptoAmount || null;
    const finalCryptoCurrency = cryptomusResult.cryptoCurrency || resolvedCryptoCurrency;

    const completeRawResponse = {
      ...(typeof cryptomusResult.rawResponse === "object" && cryptomusResult.rawResponse !== null
        ? cryptomusResult.rawResponse
        : {}),
      address: resolvedAddress,
      network: finalNetwork,
      payer_amount: resolvedCryptoAmount,
      payer_currency: finalCryptoCurrency,
      provider_invoice_url: cryptomusResult.invoiceUrl,
      source: "mobile_v1",
    };

    const transaction = await prisma.cryptomusTransaction.create({
      data: {
        order_id: orderId,
        user_id: user.id,
        merchant_id: setting.merchant_id,
        amount: new Prisma.Decimal(depositAmount),
        currency: depositCurrency,
        crypto_amount: resolvedCryptoAmount ? new Prisma.Decimal(resolvedCryptoAmount) : null,
        crypto_currency: finalCryptoCurrency,
        payment_status: "pending",
        invoice_url: cryptomusResult.invoiceUrl,
        raw_response: JSON.stringify(completeRawResponse),
      },
    });

    try {
      const depositPayload = {
        order_id: orderId,
        username: user.username,
        amount: depositAmount,
        currency: transaction.currency,
        status: "pending",
        create_at: transaction.create_at.toISOString(),
      };

      await Promise.allSettled([
        pusherServer.trigger("private-admin-notifications", "deposit-created", depositPayload),
        pusherServer.trigger("private-admin-deposits", "deposit-created", depositPayload),
        pusherServer.trigger(`private-member-${user.uuid}`, "deposit-created", depositPayload),
      ]);
    } catch (pErr) {
      console.warn("[Pusher] Mobile deposit broadcast error:", pErr);
    }

    traceMobileApi({
      action: "MOBILE_DEPOSIT_CREATE",
      status: "SUCCESS",
      status_code: 200,
      user_id: user.id,
      username: user.username,
      ip,
      user_agent: userAgent,
      endpoint: "/api/mobile/v1/deposit",
      method: "POST",
      response_payload: { order_id: orderId, amount: depositAmount, crypto_currency: finalCryptoCurrency },
      latency_ms: Date.now() - startTime,
    });

    const details = parseRawDetails(transaction.raw_response);

    return NextResponse.json(
      {
        success: true,
        message: `Invoice deposit ${orderId} berhasil dibuat!`,
        data: {
          order_id: orderId,
          amount: depositAmount,
          currency: transaction.currency,
          crypto_amount: resolvedCryptoAmount ? Number(resolvedCryptoAmount) : null,
          crypto_currency: finalCryptoCurrency,
          address: resolvedAddress,
          network: finalNetwork,
          payment_status: transaction.payment_status,
          invoice_url: transaction.invoice_url,
          expires_at: details.expires_at,
          create_at: transaction.create_at.toISOString(),
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("POST /api/mobile/v1/deposit error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal membuat invoice deposit." },
      { status: 500 }
    );
  }
}
