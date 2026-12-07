import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getBaseUrl } from "@/lib/base-url";
import { prisma } from "@/lib/prisma";
import {
  deduplicateSitemapEntries,
  normalizeCanonicalBaseUrl,
  RESERVED_CUSTOM_PAGE_SLUGS,
  resolveSitemapImageUrl,
} from "@/lib/seo-utils";

const BASELINE_STATIC_LASTMOD = new Date("2026-12-01T00:00:00.000Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Opt into dynamic runtime so /sitemap.xml generates on-demand with live canonical domain & DB records
  await connection();

  const baseUrl = normalizeCanonicalBaseUrl(await getBaseUrl());
  const defaultOgImage = `${baseUrl}/og-image.jpg`;

  const [articlesRes, customPagesRes, latestServiceRes] = await Promise.allSettled([
    prisma.blogArticle.findMany({
      where: { status: "PUBLISHED" },
      select: {
        slug: true,
        cover_image: true,
        update_at: true,
        published_at: true,
        create_at: true,
      },
      orderBy: { published_at: "desc" },
    }),
    prisma.customPage.findMany({
      where: { status: "PUBLISHED" },
      select: {
        slug: true,
        update_at: true,
        create_at: true,
      },
      orderBy: { update_at: "desc" },
    }),
    prisma.service.findFirst({
      orderBy: { update_at: "desc" },
      select: { update_at: true },
    }),
  ]);

  const articles = articlesRes.status === "fulfilled" ? articlesRes.value : [];
  if (articlesRes.status === "rejected") {
    console.error("[Sitemap] Error fetching blog articles:", articlesRes.reason);
  }

  const customPages = customPagesRes.status === "fulfilled" ? customPagesRes.value : [];
  if (customPagesRes.status === "rejected") {
    console.error("[Sitemap] Error fetching custom pages:", customPagesRes.reason);
  }

  const latestServiceDate =
    (latestServiceRes.status === "fulfilled" && latestServiceRes.value?.update_at) ||
    BASELINE_STATIC_LASTMOD;

  const latestBlogDate =
    articles.length > 0
      ? articles[0].update_at || articles[0].published_at || articles[0].create_at
      : BASELINE_STATIC_LASTMOD;

  const filteredCustomPages = customPages.filter(
    (page) =>
      page.slug &&
      !RESERVED_CUSTOM_PAGE_SLUGS.has(page.slug.toLowerCase()) &&
      !page.slug.toLowerCase().startsWith("merchant")
  );

  const latestCustomPageDate =
    filteredCustomPages.length > 0
      ? filteredCustomPages[0].update_at || filteredCustomPages[0].create_at
      : BASELINE_STATIC_LASTMOD;

  const latestSiteActivity = new Date(
    Math.max(
      latestBlogDate.getTime(),
      latestServiceDate.getTime(),
      latestCustomPageDate.getTime(),
      BASELINE_STATIC_LASTMOD.getTime()
    )
  );

  // 1. Core Public & High-Priority Pages (ordered by crawl priority)
  const staticUrls: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: latestSiteActivity,
      changeFrequency: "daily",
      priority: 1.0,
      images: [defaultOgImage],
    },
    {
      url: `${baseUrl}/services`,
      lastModified: latestServiceDate,
      changeFrequency: "daily",
      priority: 0.95,
      images: [defaultOgImage],
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: latestBlogDate,
      changeFrequency: "daily",
      priority: 0.9,
      images: [defaultOgImage],
    },
    {
      url: `${baseUrl}/documentasi`,
      lastModified: BASELINE_STATIC_LASTMOD,
      changeFrequency: "weekly",
      priority: 0.85,
      images: [defaultOgImage],
    },
    {
      url: `${baseUrl}/page/show`,
      lastModified: latestCustomPageDate,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about-us`,
      lastModified: BASELINE_STATIC_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact-us`,
      lastModified: BASELINE_STATIC_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/policy`,
      lastModified: BASELINE_STATIC_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: BASELINE_STATIC_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // 2. Published Blog Articles with Image Sitemap entries
  const blogArticleUrls: MetadataRoute.Sitemap = articles.map((art) => ({
    url: `${baseUrl}/blog/${art.slug}`,
    lastModified: art.update_at || art.published_at || art.create_at || BASELINE_STATIC_LASTMOD,
    changeFrequency: "weekly",
    priority: 0.85,
    images: [resolveSitemapImageUrl(art.cover_image, baseUrl)],
  }));

  // 3. Published Custom Pages (filtered against reserved slugs)
  const customPageUrls: MetadataRoute.Sitemap = filteredCustomPages.map((page) => ({
    url: `${baseUrl}/${page.slug}`,
    lastModified: page.update_at || page.create_at || BASELINE_STATIC_LASTMOD,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return deduplicateSitemapEntries([
    ...staticUrls,
    ...blogArticleUrls,
    ...customPageUrls,
  ]);
}
