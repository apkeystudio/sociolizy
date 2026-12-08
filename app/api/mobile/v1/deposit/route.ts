import crypto from "node:crypto";
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { createCryptomusInvoice } from "@/lib/cryptomus";
import {
  buildMobileDepositInvoiceData,
  DEFAULT_INVOICE_LIFETIME_SECONDS,
  DEPOSIT_NETWORK_LABELS,
  EXPIRABLE_PENDING_STATUSES,
  getDefaultNetworkForCoin,
  isSupportedDepositPair,
  parseDepositRawDetails,
  resolveCryptomusCallbackUrls,
  SUPPORTED_DEPOSIT_COINS,
} from "@/lib/mobile-deposit-validation";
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

/**
 * GET /api/mobile/v1/deposit
 * Mengambil konfigurasi deposit Cryptomus, daftar koin/jaringan, saldo user, dan invoice pending aktif (24 jam terakhir).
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

    const resolvedUrls = resolveCryptomusCallbackUrls({
      webhookUrl: setting?.webhook_url,
      returnUrl: setting?.return_url,
    });
    const hasCredentials = Boolean(setting?.merchant_id && setting?.payment_key);

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const pendingInvoices = await prisma.cryptomusTransaction.findMany({
      where: {
        user_id: user.id,
        payment_status: { in: ["pending", "check", "process", "confirm_check"] },
        create_at: { gte: oneDayAgo },
      },
      orderBy: { create_at: "desc" },
      take: 15,
      select: {
        id: true,
        order_id: true,
        amount: true,
        currency: true,
        crypto_amount: true,
        crypto_currency: true,
        payment_status: true,
        txid: true,
        invoice_url: true,
        raw_response: true,
        create_at: true,
      },
    });

    const nowMs = Date.now();
    const mappedPending = await Promise.all(
      pendingInvoices.map(async (inv) => {
        const formatted = await buildMobileDepositInvoiceData(inv, nowMs);
        return formatted;
      })
    );
    const activePendingInvoices = mappedPending
      .filter(
        (inv) => !(EXPIRABLE_PENDING_STATUSES.has(inv.payment_status.toLowerCase()) && inv.is_expired)
      )
      .slice(0, 10);

    return NextResponse.json(
      {
        success: true,
        data: {
          user: {
            username: user.username,
            balance: user.balance,
          },
          setting: {
            min_deposit: setting?.min_deposit != null ? Number(setting.min_deposit) : 5,
            max_deposit: setting?.max_deposit != null ? Number(setting.max_deposit) : 5000,
            fee_percent: setting?.fee_percent != null ? Number(setting.fee_percent) : 0,
            currency: setting?.currency || "USD",
            rate_usd: setting?.rate_usd != null ? Number(setting.rate_usd) : 1,
            is_active: setting?.is_active ?? false,
            is_test_mode: setting?.is_test_mode ?? false,
            has_credentials: hasCredentials,
            is_ready: Boolean(setting?.is_active && hasCredentials && resolvedUrls),
          },
          supported_coins: SUPPORTED_DEPOSIT_COINS,
          network_labels: DEPOSIT_NETWORK_LABELS,
          pending_invoices: activePendingInvoices,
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
      idempotency_key?: unknown;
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

    const { amount, currency = "USD", to_currency = "USDT", network, idempotency_key } = parsed.value;

    const rawIdempotencyKey =
      request.headers.get("idempotency-key")?.trim() ||
      (typeof idempotency_key === "string" ? idempotency_key.trim() : "");
    if (rawIdempotencyKey && !/^[A-Za-z0-9_-]{8,64}$/.test(rawIdempotencyKey)) {
      return NextResponse.json(
        { success: false, message: "Idempotency-Key tidak valid (8-64 karakter alfanumerik, '-' atau '_')." },
        { status: 400 }
      );
    }
    const idempotencyKey = rawIdempotencyKey || null;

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
      typeof to_currency === "string" && to_currency.trim()
        ? to_currency.trim().toUpperCase()
        : "USDT";
    if (!/^[A-Z0-9]{2,10}$/.test(resolvedCryptoCurrency)) {
      return NextResponse.json(
        { success: false, message: "Kode mata uang kripto tidak valid." },
        { status: 400 }
      );
    }

    const defaultNetwork = getDefaultNetworkForCoin(resolvedCryptoCurrency) || "tron";
    const resolvedNetwork =
      typeof network === "string" && network.trim()
        ? network.trim().toLowerCase()
        : network === undefined || network === null || network === ""
        ? defaultNetwork
        : String(network).trim().toLowerCase();
    if (!resolvedNetwork || !/^[a-z0-9_-]{2,20}$/.test(resolvedNetwork)) {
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

    const minDeposit = setting.min_deposit != null ? Number(setting.min_deposit) : 5;
    const maxDeposit = setting.max_deposit != null ? Number(setting.max_deposit) : 5000;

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

    if (idempotencyKey) {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const recentPending = await prisma.cryptomusTransaction.findMany({
        where: {
          user_id: user.id,
          payment_status: { in: ["pending", "check", "process", "confirm_check"] },
          create_at: { gte: twoHoursAgo },
        },
        orderBy: { create_at: "desc" },
        take: 15,
      });

      const nowMs = Date.now();
      for (const existingTx of recentPending) {
        const existingDetails = parseDepositRawDetails(
          existingTx.raw_response,
          existingTx.create_at,
          nowMs
        );
        if (existingDetails.idempotency_key === idempotencyKey && !existingDetails.is_expired) {
          if (
            Math.abs(Number(existingTx.amount) - depositAmount) > 0.001 ||
            existingTx.crypto_currency !== resolvedCryptoCurrency ||
            (existingDetails.network && existingDetails.network !== resolvedNetwork)
          ) {
            return NextResponse.json(
              {
                success: false,
                message: "Idempotency-Key sudah digunakan untuk parameter deposit yang berbeda.",
              },
              { status: 409 }
            );
          }
          return NextResponse.json(
            {
              success: true,
              idempotent_replay: true,
              message: `Invoice deposit ${existingTx.order_id} ditemukan.`,
              data: await buildMobileDepositInvoiceData(existingTx, nowMs),
            },
            { headers: NO_STORE_HEADERS }
          );
        }
      }
    }

    const orderId = generateDepositOrderId();
    const callbackUrls = resolveCryptomusCallbackUrls({
      webhookUrl: setting.webhook_url,
      returnUrl: setting.return_url,
      orderId,
    });

    if (!callbackUrls) {
      return NextResponse.json(
        {
          success: false,
          message:
            "URL aplikasi HTTPS belum dikonfigurasi. Atur APP_URL/NEXT_PUBLIC_APP_URL atau Webhook URL HTTPS di pengaturan Cryptomus.",
        },
        { status: 503 }
      );
    }

    const { urlCallback, urlReturn } = callbackUrls;
    const requestFingerprint = crypto
      .createHash("sha256")
      .update(JSON.stringify([depositAmount, depositCurrency, resolvedCryptoCurrency, resolvedNetwork]))
      .digest("hex");

    if (idempotencyKey) {
      try {
        await prisma.mobileDepositIdempotency.create({
          data: {
            user_id: user.id,
            idempotency_key: idempotencyKey,
            fingerprint: requestFingerprint,
            order_id: orderId,
          },
        });
      } catch (error) {
        if ((error as { code?: string })?.code !== "P2002") throw error;
        const existing = await prisma.mobileDepositIdempotency.findUnique({
          where: { user_id_idempotency_key: { user_id: user.id, idempotency_key: idempotencyKey } },
        });
        if (!existing) throw error;
        if (existing.fingerprint !== requestFingerprint) {
          return NextResponse.json(
            { success: false, message: "Idempotency-Key sudah digunakan untuk parameter deposit yang berbeda." },
            { status: 409 }
          );
        }
        const existingTx = await prisma.cryptomusTransaction.findFirst({
          where: { order_id: existing.order_id, user_id: user.id },
        });
        if (existingTx) {
          await prisma.mobileDepositIdempotency.update({ where: { id: existing.id }, data: { status: "completed" } });
          return NextResponse.json(
            { success: true, idempotent_replay: true, message: `Invoice deposit ${existingTx.order_id} ditemukan.`, data: await buildMobileDepositInvoiceData(existingTx) },
            { headers: NO_STORE_HEADERS }
          );
        }
        return NextResponse.json(
          { success: false, message: "Permintaan invoice dengan key ini masih diproses. Coba lagi sebentar." },
          { status: 409, headers: { "Retry-After": "2", ...NO_STORE_HEADERS } }
        );
      }
    }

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
      if (idempotencyKey) {
        await prisma.mobileDepositIdempotency.updateMany({
          where: { user_id: user.id, idempotency_key: idempotencyKey, status: "processing" },
          data: { status: "failed" },
        });
      }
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
    const rawExpiredAt =
      cryptomusResult.rawResponse?.result?.expired_at ??
      cryptomusResult.rawResponse?.expired_at ??
      Math.floor(Date.now() / 1000) + DEFAULT_INVOICE_LIFETIME_SECONDS;

    const completeRawResponse = {
      ...(typeof cryptomusResult.rawResponse === "object" && cryptomusResult.rawResponse !== null
        ? cryptomusResult.rawResponse
        : {}),
      address: resolvedAddress,
      ...(cryptomusResult.addressQrCode ? { address_qr_code: cryptomusResult.addressQrCode } : {}),
      network: finalNetwork,
      payer_amount: resolvedCryptoAmount,
      payer_currency: finalCryptoCurrency,
      provider_invoice_url: cryptomusResult.invoiceUrl,
      expired_at: rawExpiredAt,
      source: "mobile_v1",
      ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
    };

    const transaction = await prisma.$transaction(async (db) => {
      const created = await db.cryptomusTransaction.create({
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
      if (idempotencyKey) {
        await db.mobileDepositIdempotency.update({
          where: { user_id_idempotency_key: { user_id: user.id, idempotency_key: idempotencyKey } },
          data: { status: "completed" },
        });
      }
      return created;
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

    return NextResponse.json(
      {
        success: true,
        message: `Invoice deposit ${orderId} berhasil dibuat!`,
        data: await buildMobileDepositInvoiceData(transaction),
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
