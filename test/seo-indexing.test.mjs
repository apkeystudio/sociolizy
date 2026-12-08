import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("SEO helpers normalize sociolizy.com to www.sociolizy.com and deduplicate sitemap entries", async () => {
  const seo = await import("../lib/seo-utils.ts");

  assert.equal(seo.normalizeCanonicalBaseUrl("https://sociolizy.com"), "https://www.sociolizy.com");
  assert.equal(seo.normalizeCanonicalBaseUrl("https://www.sociolizy.com/"), "https://www.sociolizy.com");
  assert.equal(seo.normalizeCanonicalBaseUrl(""), "https://www.sociolizy.com");

  assert.equal(
    seo.resolveSitemapImageUrl("/images/cover.png", "https://sociolizy.com"),
    "https://www.sociolizy.com/images/cover.png"
  );
  assert.equal(
    seo.resolveSitemapImageUrl(null, "https://www.sociolizy.com"),
    "https://www.sociolizy.com/og-image.jpg"
  );

  const deduped = seo.deduplicateSitemapEntries([
    { url: "https://www.sociolizy.com", priority: 1 },
    { url: "https://www.sociolizy.com/blog", priority: 0.9 },
    { url: "https://www.sociolizy.com", priority: 0.5 },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].priority, 1);

  assert.equal(seo.RESERVED_CUSTOM_PAGE_SLUGS.has("merchant"), true);
});

test("global Organization JSON-LD includes Sociolizy social profiles", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  const jsonLdSource = layout.match(/const aiJsonLd = (\{[\s\S]*?\n\});/);

  assert.ok(jsonLdSource, "global JSON-LD graph should be defined");

  const jsonLd = JSON.parse(jsonLdSource[1]);
  const organization = jsonLd["@graph"].find((item) => item["@type"] === "Organization");

  assert.deepEqual(organization.sameAs, [
    "https://www.instagram.com/sociolizysmm/",
    "https://www.tiktok.com/@sociolizy",
  ]);
});

test("proxy de-indexes /merchant/* with 410 Gone and cleans /auth/login?redirect=/merchant/*", () => {
  const proxy = readFileSync("proxy.ts", "utf8");
  assert.ok(proxy.includes('pathname.startsWith("/merchant/")'));
  assert.ok(proxy.includes("status: 410"));
  assert.ok(proxy.includes("X-Robots-Tag"));
  assert.ok(proxy.includes("noindex, nofollow"));
  assert.ok(proxy.includes('redirectParam.startsWith("/merchant/")'));
});

test("robots.ts blocks auth query redirects and font assets while keeping sitemap canonical", () => {
  const robots = readFileSync("app/robots.ts", "utf8");
  assert.ok(robots.includes('"/auth/login?*"'));
  assert.ok(robots.includes('"/*?redirect=*"'));
  assert.ok(robots.includes('"/_next/static/immutable/media/"'));
  assert.ok(robots.includes('"/*.woff2$"'));
  assert.ok(!robots.includes('"/merchant"'), "do not disallow /merchant in robots.txt so Google sees 410 Gone");
});

test("auth pages use canonical www.sociolizy.com URLs", () => {
  const login = readFileSync("app/auth/login/page.tsx", "utf8");
  const forgot = readFileSync("app/auth/forgot-password/page.tsx", "utf8");
  assert.ok(login.includes("https://www.sociolizy.com/auth/login"));
  assert.ok(forgot.includes("https://www.sociolizy.com/auth/forgot-password"));
});
