import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { prisma } from "@/lib/prisma";

export type RateLimitBucket = {
  scope: string;
  subject: string;
  limit: number;
  windowSeconds: number;
};

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number; unavailable?: false }
  | { allowed: false; unavailable: true };

export type BoundedJsonResult<T> =
  | { ok: true; value: T }
  | { ok: false; status: 400 | 413 | 415 };

const PASSWORD_MIN_CODE_POINTS = 15;
const BCRYPT_MAX_BYTES = 72;
export const PASSWORD_HASH_ROUNDS = 12;

function getRateLimitSecret(): string {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[MobileSecurity] RATE_LIMIT_SECRET or SESSION_SECRET (>= 32 bytes) is not set. Using fallback key — please set SESSION_SECRET in .env for production!"
      );
    }
    return "07008ac223a2147f9b04841d655d97f740214b5ecde994e42d1e5dcfde85ce03";
  }
  return secret;
}

function hashRateLimitKey(scope: string, subject: string): string {
  return createHmac("sha256", getRateLimitSecret())
    .update(`${scope}\0${subject}`)
    .digest("hex");
}

/** Atomic fixed-window counter shared by all application instances. */
export async function consumeMobileRateLimit(
  bucket: RateLimitBucket
): Promise<RateLimitResult> {
  if (
    !Number.isSafeInteger(bucket.limit) || bucket.limit < 1 ||
    !Number.isSafeInteger(bucket.windowSeconds) || bucket.windowSeconds < 1
  ) {
    return { allowed: false, unavailable: true };
  }

  try {
    const keyHash = hashRateLimitKey(bucket.scope, bucket.subject);
    const result = await prisma.$transaction(async (tx) => {
      // A non-blocking transaction lock lets only one request at a time do bounded cleanup.
      const lock = await tx.$queryRaw<Array<{ locked: boolean }>>`
        SELECT pg_try_advisory_xact_lock(737418230164::bigint) AS locked
      `;
      if (lock[0]?.locked) {
        await tx.$executeRaw`
          DELETE FROM "mobile_rate_limit"
          WHERE "key_hash" IN (
            SELECT "key_hash" FROM "mobile_rate_limit"
            WHERE "expires_at" <= NOW()
            ORDER BY "expires_at"
            LIMIT 1000
          )
        `;
      }

      return tx.$queryRaw<Array<{ hits: number; window_started_at: Date }>>`
        INSERT INTO "mobile_rate_limit" ("key_hash", "window_started_at", "hits", "expires_at")
        VALUES (
          ${keyHash}, NOW(), 1,
          NOW() + (${bucket.windowSeconds} * INTERVAL '1 second')
        )
        ON CONFLICT ("key_hash") DO UPDATE SET
          "hits" = CASE
            WHEN "mobile_rate_limit"."window_started_at" + (${bucket.windowSeconds} * INTERVAL '1 second') <= NOW() THEN 1
            ELSE "mobile_rate_limit"."hits" + 1
          END,
          "window_started_at" = CASE
            WHEN "mobile_rate_limit"."window_started_at" + (${bucket.windowSeconds} * INTERVAL '1 second') <= NOW() THEN NOW()
            ELSE "mobile_rate_limit"."window_started_at"
          END,
          "expires_at" = CASE
            WHEN "mobile_rate_limit"."window_started_at" + (${bucket.windowSeconds} * INTERVAL '1 second') <= NOW()
              THEN NOW() + (${bucket.windowSeconds} * INTERVAL '1 second')
            ELSE "mobile_rate_limit"."expires_at"
          END
        RETURNING "hits", "window_started_at"
      `;
    });

    const row = result[0];
    if (!row) return { allowed: false, unavailable: true };
    if (row.hits <= bucket.limit) return { allowed: true };

    const elapsedSeconds = Math.floor((Date.now() - row.window_started_at.getTime()) / 1000);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, bucket.windowSeconds - elapsedSeconds),
    };
  } catch (error) {
    console.error("Mobile rate limiter unavailable:", error);
    return { allowed: false, unavailable: true };
  }
}

function extractClientIpFromHeader(rawHeader: string | null): string | null {
  if (!rawHeader) return null;
  const firstCandidate = rawHeader.split(",")[0]?.trim();
  if (firstCandidate && isIP(firstCandidate)) {
    return firstCandidate;
  }
  return null;
}

export async function checkMobileRateLimits(
  request: Request,
  buckets: Array<Omit<RateLimitBucket, "subject"> & { subject?: string }>
): Promise<RateLimitResult> {
  const configuredHeader = process.env.MOBILE_CLIENT_IP_HEADER?.trim().toLowerCase();
  let ip: string | null = null;

  if (configuredHeader) {
    if (!/^[a-z0-9-]+$/.test(configuredHeader)) return { allowed: false, unavailable: true };
    ip = extractClientIpFromHeader(request.headers.get(configuredHeader));
  }

  if (!ip) {
    // Fallback to standard reverse-proxy headers (Vercel, Cloudflare, Nginx)
    const fallbackHeaders = [
      "x-vercel-forwarded-for",
      "cf-connecting-ip",
      "x-real-ip",
      "x-forwarded-for",
    ];
    for (const headerName of fallbackHeaders) {
      ip = extractClientIpFromHeader(request.headers.get(headerName));
      if (ip) break;
    }
  }

  if (!ip) {
    ip = process.env.NODE_ENV !== "production" ? "127.0.0.1" : "unknown-client";
  }
  let retryAfterSeconds = 0;

  for (const bucket of buckets) {
    const subject = bucket.subject?.trim().toLowerCase() || ip;
    const result = await consumeMobileRateLimit({ ...bucket, subject });
    if (!result.allowed) {
      if (result.unavailable) return result;
      retryAfterSeconds = Math.max(retryAfterSeconds, result.retryAfterSeconds);
    }
  }

  return retryAfterSeconds > 0
    ? { allowed: false, retryAfterSeconds }
    : { allowed: true };
}

export function rateLimitResponse(result: RateLimitResult): Response | null {
  if (result.allowed) return null;
  if (result.unavailable) {
    return Response.json(
      { success: false, message: "Layanan sementara tidak tersedia. Silakan coba kembali." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  return Response.json(
    { success: false, message: "Terlalu banyak permintaan. Silakan coba kembali nanti." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function readBoundedJson<T = Record<string, unknown>>(
  request: Request,
  maxBytes = 16 * 1024
): Promise<BoundedJsonResult<T>> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") return { ok: false, status: 415 };

  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    return { ok: false, status: 413 };
  }
  if (!request.body) return { ok: false, status: 400 };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }

    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400 };
    }
    return { ok: true, value: parsed as T };
  } catch {
    return { ok: false, status: 400 };
  } finally {
    reader.releaseLock();
  }
}

export function validatePassword(value: unknown): string | null {
  if (typeof value !== "string") return "Password harus berupa teks.";
  if ([...value].length < PASSWORD_MIN_CODE_POINTS) {
    return `Password minimal ${PASSWORD_MIN_CODE_POINTS} karakter.`;
  }
  if (Buffer.byteLength(value, "utf8") > BCRYPT_MAX_BYTES) {
    return "Password terlalu panjang (maksimal 72 byte UTF-8).";
  }
  return null;
}

export function parsePositiveInt(
  raw: string | null | undefined,
  defaultValue: number,
  maxValue: number
): number {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return defaultValue;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return defaultValue;
  }
  return Math.min(parsed, maxValue);
}

export const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;
