import QRCode from "qrcode";

export const SUPPORTED_DEPOSIT_COINS = [
  { coin: "USDT", name: "Tether USD", networks: ["tron", "bsc", "eth", "polygon", "ton"] },
  { coin: "USDC", name: "USD Coin", networks: ["bsc", "eth", "polygon"] },
  { coin: "TRX", name: "TRON", networks: ["tron"] },
  { coin: "BNB", name: "BNB Smart Chain", networks: ["bsc"] },
  { coin: "ETH", name: "Ethereum", networks: ["eth"] },
  { coin: "BTC", name: "Bitcoin", networks: ["btc"] },
  { coin: "LTC", name: "Litecoin", networks: ["ltc"] },
  { coin: "TON", name: "Toncoin", networks: ["ton"] },
  { coin: "SOL", name: "Solana", networks: ["sol"] },
] as const;

export const DEPOSIT_NETWORK_LABELS: Record<string, string> = {
  tron: "Tron (TRC-20)",
  bsc: "BNB Smart Chain (BEP-20)",
  eth: "Ethereum (ERC-20)",
  polygon: "Polygon (POS)",
  ton: "TON Network",
  btc: "Bitcoin Network",
  ltc: "Litecoin Network",
  sol: "Solana Network",
};

export const DEFAULT_INVOICE_LIFETIME_SECONDS = 3600;
export const PENDING_DEPOSIT_STATUSES = new Set(["pending", "check", "process", "confirm_check"]);
export const EXPIRABLE_PENDING_STATUSES = new Set(["pending", "check"]);
export const PAID_DEPOSIT_STATUSES = new Set(["paid", "paid_over"]);
export const CANCELABLE_DEPOSIT_STATUSES = new Set(["pending", "check"]);
export const BLOCKCHAIN_CONFIRMING_STATUSES = new Set(["process", "confirm_check"]);

export function getNetworkLabel(network: string | null | undefined): string | null {
  if (!network || typeof network !== "string") return null;
  const normalized = network.trim().toLowerCase();
  if (!normalized) return null;
  return DEPOSIT_NETWORK_LABELS[normalized] || normalized.toUpperCase();
}

export function getDefaultNetworkForCoin(coin: string): string | null {
  const normalizedCoin = coin.trim().toUpperCase();
  const entry = SUPPORTED_DEPOSIT_COINS.find((item) => item.coin === normalizedCoin);
  return entry ? entry.networks[0] : null;
}

export function isSupportedDepositPair(coin: string, network: string): boolean {
  const normalizedCoin = coin.trim().toUpperCase();
  const normalizedNetwork = network.trim().toLowerCase();

  return SUPPORTED_DEPOSIT_COINS.some(
    (supportedCoin) =>
      supportedCoin.coin === normalizedCoin &&
      supportedCoin.networks.some((supportedNetwork) => supportedNetwork === normalizedNetwork)
  );
}

export function parseHttpsOrigin(
  rawUrl: string | null | undefined,
  allowBareHost = false
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate = allowBareHost && !trimmed.includes("://") ? `https://${trimmed}` : trimmed;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "https:" ? parsed.origin : null;
  } catch {
    return null;
  }
}

function formatReturnUrl(baseReturnUrl: string, orderId: string): string {
  if (baseReturnUrl.includes("{order_id}")) {
    return baseReturnUrl.replaceAll("{order_id}", encodeURIComponent(orderId));
  }
  const withoutTrailingSlash = baseReturnUrl.replace(/\/+$/, "");
  if (withoutTrailingSlash.endsWith("/deposit")) {
    return `${withoutTrailingSlash}/${encodeURIComponent(orderId)}`;
  }
  return baseReturnUrl;
}

export interface ResolveCryptomusCallbackParams {
  env?: Record<string, string | undefined>;
  webhookUrl?: string | null;
  returnUrl?: string | null;
  orderId?: string;
}

export interface ResolvedCryptomusUrls {
  origin: string;
  urlCallback: string;
  urlReturn: string;
}

/**
 * Resolves canonical HTTPS origin, callback URL, and return URL from trusted
 * server environment variables or saved Cryptomus gateway settings.
 * Never reads untrusted request headers.
 */
export function resolveCryptomusCallbackUrls({
  env = process.env,
  webhookUrl,
  returnUrl,
  orderId = "",
}: ResolveCryptomusCallbackParams = {}): ResolvedCryptomusUrls | null {
  const originCandidates: Array<string | null> = [
    parseHttpsOrigin(env.APP_URL),
    parseHttpsOrigin(env.NEXT_PUBLIC_APP_URL),
    parseHttpsOrigin(env.NEXT_PUBLIC_SITE_URL),
    parseHttpsOrigin(env.SITE_URL),
    parseHttpsOrigin(env.NEXTAUTH_URL),
    parseHttpsOrigin(env.VERCEL_PROJECT_PRODUCTION_URL, true),
    parseHttpsOrigin(env.VERCEL_URL, true),
    parseHttpsOrigin(webhookUrl),
    parseHttpsOrigin(returnUrl),
  ];

  const origin = originCandidates.find((candidate): candidate is string => Boolean(candidate));
  if (!origin) return null;

  const cleanWebhook = webhookUrl?.trim() || "";
  const validAbsoluteWebhook = parseHttpsOrigin(cleanWebhook) ? cleanWebhook : null;
  const urlCallback = validAbsoluteWebhook
    ? validAbsoluteWebhook
    : cleanWebhook.startsWith("/")
    ? `${origin}${cleanWebhook}`
    : `${origin}/api/payment/cryptomus/webhook`;

  const cleanReturn = returnUrl?.trim() || "";
  const validAbsoluteReturn = parseHttpsOrigin(cleanReturn) ? cleanReturn : null;
  const baseReturn = validAbsoluteReturn
    ? validAbsoluteReturn
    : cleanReturn.startsWith("/")
    ? `${origin}${cleanReturn}`
    : `${origin}/member/history/deposit`;

  const urlReturn = orderId ? formatReturnUrl(baseReturn, orderId) : baseReturn;

  return { origin, urlCallback, urlReturn };
}

function parseExpiresAtIso(
  rawValue: unknown,
  createAt?: Date | string | null
): string | null {
  if (typeof rawValue === "number" && Number.isFinite(rawValue) && rawValue > 0) {
    const ms = rawValue > 1e12 ? rawValue : rawValue * 1000;
    return new Date(ms).toISOString();
  }
  if (typeof rawValue === "string" && rawValue.trim()) {
    const trimmed = rawValue.trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const numeric = Number(trimmed);
      if (Number.isFinite(numeric) && numeric > 0) {
        const ms = numeric > 1e12 ? numeric : numeric * 1000;
        return new Date(ms).toISOString();
      }
    }
    const parsedMs = Date.parse(trimmed);
    if (!Number.isNaN(parsedMs)) {
      return new Date(parsedMs).toISOString();
    }
  }
  if (createAt) {
    const createdMs = createAt instanceof Date ? createAt.getTime() : Date.parse(createAt);
    if (!Number.isNaN(createdMs)) {
      return new Date(createdMs + DEFAULT_INVOICE_LIFETIME_SECONDS * 1000).toISOString();
    }
  }
  return null;
}

export interface ParsedDepositRawDetails {
  address: string | null;
  address_qr_code: string | null;
  network: string | null;
  expires_at: string | null;
  is_expired: boolean;
  idempotency_key: string | null;
}

export function parseDepositRawDetails(
  raw: string | null,
  createAt?: Date | string | null,
  nowMs = Date.now()
): ParsedDepositRawDetails {
  let parsed: Record<string, unknown> | null = null;
  if (raw) {
    try {
      const obj: unknown = JSON.parse(raw);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        parsed = obj as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }
  }

  const nestedResult =
    parsed?.result && typeof parsed.result === "object" && !Array.isArray(parsed.result)
      ? (parsed.result as Record<string, unknown>)
      : null;

  const address =
    typeof parsed?.address === "string" && parsed.address
      ? parsed.address
      : typeof nestedResult?.address === "string" && nestedResult.address
      ? nestedResult.address
      : null;

  const address_qr_code =
    typeof parsed?.address_qr_code === "string" && parsed.address_qr_code
      ? parsed.address_qr_code
      : typeof nestedResult?.address_qr_code === "string" && nestedResult.address_qr_code
      ? nestedResult.address_qr_code
      : null;

  const network =
    typeof parsed?.network === "string" && parsed.network
      ? parsed.network
      : typeof nestedResult?.network === "string" && nestedResult.network
      ? nestedResult.network
      : null;

  const rawExpiredAt = parsed?.expired_at ?? nestedResult?.expired_at ?? parsed?.expires_at;
  const expires_at = parseExpiresAtIso(rawExpiredAt, createAt);
  const expiresMs = expires_at ? Date.parse(expires_at) : NaN;
  const is_expired = Number.isFinite(expiresMs) ? nowMs >= expiresMs : false;
  const idempotency_key =
    typeof parsed?.idempotency_key === "string" && parsed.idempotency_key
      ? parsed.idempotency_key
      : null;

  return { address, address_qr_code, network, expires_at, is_expired, idempotency_key };
}

/**
 * Merges incoming Cryptomus payment info with previously stored invoice metadata
 * so address, network, expiration, source, and idempotency key are preserved across syncs.
 */
export function mergeDepositRawResponse(
  existingRaw: string | null,
  incomingRaw: unknown
): Record<string, unknown> {
  let existingObj: Record<string, unknown> = {};
  if (existingRaw) {
    try {
      const parsed = JSON.parse(existingRaw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        existingObj = parsed as Record<string, unknown>;
      }
    } catch {
      existingObj = {};
    }
  }

  const incomingObj =
    incomingRaw && typeof incomingRaw === "object" && !Array.isArray(incomingRaw)
      ? (incomingRaw as Record<string, unknown>)
      : {};

  const existingDetails = parseDepositRawDetails(existingRaw);
  const preservedExpiredAt =
    existingObj.expired_at ??
    (existingObj.result && typeof existingObj.result === "object"
      ? (existingObj.result as Record<string, unknown>).expired_at
      : undefined);

  return {
    ...existingObj,
    ...incomingObj,
    address: incomingObj.address || existingDetails.address || null,
    network: incomingObj.network || existingDetails.network || null,
    ...(existingDetails.address_qr_code && !incomingObj.address_qr_code
      ? { address_qr_code: existingDetails.address_qr_code }
      : {}),
    ...(preservedExpiredAt !== undefined && incomingObj.expired_at === undefined
      ? { expired_at: preservedExpiredAt }
      : {}),
    ...(existingObj.provider_invoice_url && !incomingObj.provider_invoice_url
      ? { provider_invoice_url: existingObj.provider_invoice_url }
      : {}),
    ...(existingObj.source && !incomingObj.source ? { source: existingObj.source } : {}),
    ...(existingObj.idempotency_key && !incomingObj.idempotency_key
      ? { idempotency_key: existingObj.idempotency_key }
      : {}),
  };
}

export interface DepositUiStatus {
  is_paid: boolean;
  is_expired: boolean;
  is_final: boolean;
  can_cancel: boolean;
  status_label: string;
}

export function getDepositUiStatus(paymentStatus: string, timeExpired: boolean): DepositUiStatus {
  const status = paymentStatus.trim().toLowerCase();
  if (PAID_DEPOSIT_STATUSES.has(status)) {
    return {
      is_paid: true,
      is_expired: false,
      is_final: true,
      can_cancel: false,
      status_label: "Pembayaran Diterima",
    };
  }
  if (status === "cancel" || status === "canceled" || status === "cancelled") {
    return {
      is_paid: false,
      is_expired: false,
      is_final: true,
      can_cancel: false,
      status_label: "Dibatalkan",
    };
  }
  if (status === "expired" || (EXPIRABLE_PENDING_STATUSES.has(status) && timeExpired)) {
    return {
      is_paid: false,
      is_expired: true,
      is_final: true,
      can_cancel: false,
      status_label: "Kedaluwarsa",
    };
  }
  if (status === "wrong_amount" || status === "fail" || status === "failed" || status === "system_fail") {
    return {
      is_paid: false,
      is_expired: false,
      is_final: true,
      can_cancel: false,
      status_label: status === "wrong_amount" ? "Nominal Tidak Sesuai" : "Pembayaran Gagal",
    };
  }
  if (BLOCKCHAIN_CONFIRMING_STATUSES.has(status)) {
    return {
      is_paid: false,
      is_expired: false,
      is_final: false,
      can_cancel: false,
      status_label: "Menunggu Konfirmasi Blockchain",
    };
  }
  return {
    is_paid: false,
    is_expired: false,
    is_final: false,
    can_cancel: CANCELABLE_DEPOSIT_STATUSES.has(status),
    status_label: "Menunggu Pembayaran",
  };
}

export function getExpiresInSeconds(
  expiresAtIso: string | null,
  nowMs = Date.now()
): number {
  if (!expiresAtIso) return 0;
  const expiresMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expiresMs)) return 0;
  return Math.max(0, Math.floor((expiresMs - nowMs) / 1000));
}

export async function generateQrCodeDataUrl(payload: string | null): Promise<string | null> {
  if (!payload || !payload.trim()) return null;
  try {
    return await QRCode.toDataURL(payload.trim(), {
      width: 320,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    });
  } catch {
    return null;
  }
}

export interface DepositRecordLike {
  id: number;
  order_id: string;
  amount: unknown;
  currency: string;
  crypto_amount: unknown;
  crypto_currency: string | null;
  payment_status: string;
  txid?: string | null;
  invoice_url: string | null;
  raw_response: string | null;
  create_at: Date;
  update_at?: Date;
}

export async function buildMobileDepositInvoiceData(
  tx: DepositRecordLike,
  nowMs = Date.now()
) {
  const details = parseDepositRawDetails(tx.raw_response, tx.create_at, nowMs);
  const uiStatus = getDepositUiStatus(tx.payment_status, details.is_expired);
  const qrPayload = details.address;
  const qrCode = (await generateQrCodeDataUrl(qrPayload)) || details.address_qr_code;

  return {
    id: tx.id,
    order_id: tx.order_id,
    payment_mode: "in_app" as const,
    amount: Number(tx.amount),
    currency: tx.currency,
    crypto_amount: tx.crypto_amount != null ? Number(tx.crypto_amount) : null,
    crypto_currency: tx.crypto_currency,
    address: details.address,
    network: details.network,
    network_label: getNetworkLabel(details.network),
    qr_payload: qrPayload,
    qr_code: qrCode,
    payment_status: tx.payment_status,
    status_label: uiStatus.status_label,
    is_paid: uiStatus.is_paid,
    is_expired: uiStatus.is_expired,
    is_final: uiStatus.is_final,
    can_cancel: uiStatus.can_cancel,
    txid: tx.txid ?? null,
    expires_at: details.expires_at,
    expires_in_seconds: uiStatus.is_final ? 0 : getExpiresInSeconds(details.expires_at, nowMs),
    invoice_url: tx.invoice_url,
    create_at: tx.create_at.toISOString(),
    ...(tx.update_at ? { update_at: tx.update_at.toISOString() } : {}),
  };
}
