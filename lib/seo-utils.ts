export const CANONICAL_ORIGIN = "https://www.sociolizy.com";

export const RESERVED_CUSTOM_PAGE_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "blog",
  "member",
  "merchant",
  "pay",
  "services",
  "service",
  "about",
  "about-us",
  "contact",
  "contact-us",
  "privacy",
  "policy",
  "terms",
  "doc",
  "docs",
  "documentasi",
  "dokumentasi",
  "documentation",
  "page",
  "show",
  "login",
  "register",
  "logout",
  "sitemap",
  "robots",
  "feed",
  "favicon",
  "icon",
  "opengraph-image",
  "twitter-image",
]);

/**
 * Ensures production Sociolizy URLs always use the canonical https://www.sociolizy.com host
 * so sitemaps and robots.txt never emit 308-redirecting non-www URLs.
 */
export function normalizeCanonicalBaseUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl || !rawUrl.trim()) return CANONICAL_ORIGIN;
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === "sociolizy.com" || host === "www.sociolizy.com") {
      return CANONICAL_ORIGIN;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

export function resolveSitemapImageUrl(
  rawImage: string | null | undefined,
  baseUrl: string
): string {
  const cleanBase = normalizeCanonicalBaseUrl(baseUrl);
  if (!rawImage || typeof rawImage !== "string") {
    return `${cleanBase}/og-image.jpg`;
  }
  const trimmed = rawImage.trim();
  if (!trimmed) return `${cleanBase}/og-image.jpg`;
  if (trimmed.startsWith("/")) {
    return `${cleanBase}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    // Fallback below
  }
  return `${cleanBase}/og-image.jpg`;
}

export function deduplicateSitemapEntries<T extends { url: string }>(entries: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const entry of entries) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    unique.push(entry);
  }
  return unique;
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
