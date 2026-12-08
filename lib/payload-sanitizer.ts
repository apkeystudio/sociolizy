const SENSITIVE_KEYS = new Set([
  "password",
  "pass",
  "pin",
  "token",
  "accesstoken",
  "refreshtoken",
  "sessiontoken",
  "secret",
  "secretkey",
  "apikey",
  "paymentkey",
  "payoutkey",
  "sign",
  "signature",
  "key",
  "authorization",
  "cookie",
  "credential",
  "privatekey",
]);

/** Remove credential values entirely before persisting diagnostic payloads. */
export function sanitizePayload(data: unknown, depth = 0): unknown {
  if (depth > 5) return "[Deep Object]";
  if (data === null || data === undefined) return data;

  if (typeof data === "string") {
    return data.length > 5000 ? `${data.slice(0, 5000)}... [truncated]` : data;
  }

  if (typeof data !== "object") return data;

  if (Array.isArray(data)) {
    if (data.length > 50) {
      const slice = data.slice(0, 50).map((item) => sanitizePayload(item, depth + 1));
      slice.push(`... [${data.length - 50} more items]`);
      return slice;
    }
    return data.map((item) => sanitizePayload(item, depth + 1));
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    sanitized[key] = SENSITIVE_KEYS.has(normalizedKey)
      ? "[REDACTED]"
      : sanitizePayload(value, depth + 1);
  }
  return sanitized;
}
