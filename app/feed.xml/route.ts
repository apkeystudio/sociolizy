import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/base-url";
import {
  escapeXml,
  normalizeCanonicalBaseUrl,
  resolveSitemapImageUrl,
} from "@/lib/seo-utils";

export async function GET() {
  await connection();

  const baseUrl = normalizeCanonicalBaseUrl(await getBaseUrl());
  let articles: Array<{
    title: string;
    slug: string;
    excerpt: string | null;
    cover_image: string | null;
    author_name: string | null;
    published_at: Date | null;
    update_at: Date;
    create_at: Date;
  }> = [];

  try {
    articles = await prisma.blogArticle.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { published_at: "desc" },
      take: 50,
      select: {
        title: true,
        slug: true,
        excerpt: true,
        cover_image: true,
        author_name: true,
        published_at: true,
        update_at: true,
        create_at: true,
      },
    });
  } catch (err) {
    console.error("[RSS Feed] Error fetching blog articles:", err);
  }

  const lastBuildDate =
    articles.length > 0
      ? (articles[0].update_at || articles[0].published_at || articles[0].create_at).toUTCString()
      : new Date("2026-12-01T00:00:00.000Z").toUTCString();

  const itemsXml = articles
    .map((art) => {
      const link = `${baseUrl}/blog/${art.slug}`;
      const pubDate = (art.published_at || art.create_at).toUTCString();
      const imageUrl = resolveSitemapImageUrl(art.cover_image, baseUrl);
      const description = art.excerpt || art.title;

      return `    <item>
      <title>${escapeXml(art.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(description)}</description>
      <author>${escapeXml(art.author_name || "Sociolizy Team")}</author>
      <enclosure url="${escapeXml(imageUrl)}" type="image/jpeg" />
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Sociolizy Blog &amp; SMM Guides</title>
    <link>${escapeXml(baseUrl)}/blog</link>
    <description>Latest social media marketing strategies, SMM API guides, and platform updates from Sociolizy.</description>
    <language>en-US</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(baseUrl)}/feed.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=1800",
    },
  });
}
