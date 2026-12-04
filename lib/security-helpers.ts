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
