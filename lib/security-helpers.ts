export type LoginLevel = "Member" | "Admin";

export function getSafeLoginRedirect(
  candidate: string | null | undefined,
  level: LoginLevel | string
): string {
  const fallback = level === "Admin" ? "/admin" : "/member";
  if (!candidate || !candidate.startsWith("/")) return fallback;

  let decoded = candidate;
  try {
    for (let i = 0; i < 4; i++) {
      if (/%(?:2f|5c)/i.test(decoded)) return fallback;
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return fallback;
  }

  if (
    decoded.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(decoded)
  ) {
    return fallback;
  }

  let url: URL;
  try {
    url = new URL(decoded, "https://local.invalid");
  } catch {
    return fallback;
  }
  if (url.origin !== "https://local.invalid") return fallback;

  if (level !== "Admin" && url.pathname.startsWith("/admin")) {
    return fallback;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

export function getOrderStatusPusherChannels(memberUuid: string): string[] {
  return [
    `private-member-${memberUuid}`,
    "private-admin-orders",
    "private-admin-notifications",
  ];
}

export function canReuseMerchantPaymentSelection(
  transaction: {
    cryptomusOrderId: string | null;
    cryptoCurrency: string | null;
    cryptoNetwork: string | null;
    payAddress: string | null;
    paymentStatus: string;
  },
  coin: string,
  network: string
): boolean {
  return Boolean(
    transaction.paymentStatus === "PENDING" &&
    transaction.cryptomusOrderId &&
    transaction.payAddress &&
    transaction.cryptoCurrency?.trim().toUpperCase() === coin.trim().toUpperCase() &&
    transaction.cryptoNetwork?.trim().toUpperCase() === network.trim().toUpperCase()
  );
}

export function isMerchantPaymentExpired(
  expiresAt: Date | string | null,
  now: Date = new Date()
): boolean {
  if (!expiresAt) return false;
  const deadline = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isFinite(deadline.getTime()) && now.getTime() > deadline.getTime();
}

export function isUsableMerchantPaymentResult(result: {
  cryptomusOrderId: string | null | undefined;
  payAddress: string | null | undefined;
}): boolean {
  return Boolean(
    result.cryptomusOrderId?.trim() &&
    result.payAddress?.trim()
  );
}
