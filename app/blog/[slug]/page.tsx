import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  Clock,
  Eye,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Home,
  Tag,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { prisma } from "@/lib/prisma";
import { formatBlogDate } from "@/lib/blog-utils";
import MarkdownView from "../components/markdown-view";
import ShareButtons from "../components/share-buttons";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug } = await props.params;

  const article = await prisma.blogArticle.findUnique({
    where: { slug },
    select: {
      title: true,
      excerpt: true,
      meta_title: true,
      meta_description: true,
      cover_image: true,
      tags: true,
      published_at: true,
      update_at: true,
      author_name: true,
    },
  });

  if (!article) {
    return {
      title: "Article Not Found | Sociolizy",
    };
  }

  const title = article.meta_title || `${article.title} | Sociolizy Blog`;
  const description = article.meta_description || article.excerpt || "";
  const ogImage =
    article.cover_image ||
    "https://www.sociolizy.com/og-image.jpg";

  return {
    title,
    description,
    keywords: article.tags ? article.tags.split(",").map((t) => t.trim()) : undefined,
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.sociolizy.com/blog/${slug}`,
      siteName: "Sociolizy",
      type: "article",
      publishedTime: article.published_at?.toISOString(),
      modifiedTime: article.update_at?.toISOString(),
      authors: [article.author_name || "Sociolizy Editorial Team"],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export const instant = false;

export default async function BlogDetailPage(props: PageProps) {
  await connection();
  const { slug } = await props.params;

  const article = await prisma.blogArticle.findUnique({
    where: { slug },
    include: {
      category: true,
      author: {
        select: {
          id: true,
          username: true,
          name: true,
        },
      },
    },
  });

  if (!article || article.status !== "PUBLISHED") {
    notFound();
  }

  // Increment views count asynchronously in background
  prisma.blogArticle
    .update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    })
    .catch((err) => console.error("Error incrementing views:", err));

  // Fetch related articles (same category or latest)
  const relatedArticles = await prisma.blogArticle.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: article.id },
      ...(article.category_id ? { category_id: article.category_id } : {}),
    },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      cover_image: true,
      reading_time: true,
      published_at: true,
      category: {
        select: {
          name: true,
          slug: true,
          color: true,
        },
      },
    },
    take: 3,
    orderBy: { published_at: "desc" },
  });

  const articleUrl = `https://www.sociolizy.com/blog/${article.slug}`;

  // Structured Data Schema.org (JSON-LD) for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt || article.meta_description,
    image: article.cover_image ? [article.cover_image] : undefined,
    datePublished: article.published_at?.toISOString(),
    dateModified: article.update_at?.toISOString(),
    author: {
      "@type": "Organization",
      name: article.author_name || "Sociolizy Editorial Team",
      url: "https://www.sociolizy.com",
    },
    publisher: {
      "@type": "Organization",
      name: "Sociolizy",
      logo: {
        "@type": "ImageObject",
        url: "https://www.sociolizy.com/logo/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  };

  return (
    <SiteShell
      hero={
        <header className="pg-head">
          {/* Insert JSON-LD for Search Engines */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />

          <div className="container pg-head__in">
            {/* Breadcrumbs */}
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link href="/">
                <Home className="ico ico--sm" aria-hidden="true" />
                <span>Home</span>
              </Link>
              <ChevronRight className="ico ico--sm" aria-hidden="true" />
              <Link href="/blog">Blog</Link>
              {article.category && (
                <>
                  <ChevronRight className="ico ico--sm" aria-hidden="true" />
                  <Link href={`/blog?category=${article.category.slug}`}>
                    {article.category.name}
                  </Link>
                </>
              )}
              <ChevronRight className="ico ico--sm" aria-hidden="true" />
              <span className="crumbs__here">{article.title}</span>
            </nav>

            {/* Article Meta */}
            <div className="pg-meta">
              {article.category && (
                <Link
                  href={`/blog?category=${article.category.slug}`}
                  className="badge badge--live"
                >
                  {article.category.name}
                </Link>
              )}
              <span>
                <Clock className="ico ico--sm" aria-hidden="true" />
                <span>{article.reading_time || 3} min read</span>
              </span>
              <span>
                <Eye className="ico ico--sm" aria-hidden="true" />
                <span>{article.views + 1} views</span>
              </span>
            </div>

            {/* Article Header */}
            <h1>{article.title}</h1>

            {article.excerpt && <p className="lead">{article.excerpt}</p>}

            {/* Author & Share Bar */}
            <div className="byline">
              <div className="byline__who">
                <span className="byline__mark" aria-hidden="true">
                  SZ
                </span>
                <span>
                  <span className="byline__name">
                    {article.author_name || "Sociolizy Editorial Team"}
                  </span>
                  <span className="byline__date">
                    Published on {formatBlogDate(article.published_at)}
                  </span>
                </span>
              </div>

              {/* Share Buttons */}
              <ShareButtons title={article.title} url={articleUrl} />
            </div>
          </div>
        </header>
      }
    >
      <div className="pg-body">
        <div className="container flow flow--xl">
          {/* Featured Cover Image */}
          {article.cover_image && (
            <figure className="article__cover">
              <img
                src={article.cover_image}
                alt={article.title}
              />
            </figure>
          )}

          {/* Article Main Body (Markdown) */}
          <article className="card">
            <div className="card__body">
              <MarkdownView content={article.content} />

              {/* Article Tags */}
              {article.tags && (
                <div className="tags">
                  <span className="tags__label">
                    <Tag className="ico ico--sm" aria-hidden="true" />
                    <span>Related Topics:</span>
                  </span>
                  {article.tags.split(",").map((t, idx) => {
                    const cleanTag = t.trim();
                    return (
                      <Link
                        key={idx}
                        href={`/blog?search=${encodeURIComponent(cleanTag)}`}
                        className="tag"
                      >
                        #{cleanTag}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </article>

          {/* Related Articles Section */}
          {relatedArticles.length > 0 && (
            <section className="pg-section">
              <div className="pg-section__head pg-section__head--split">
                <h2 className="pg-sub">Related Articles</h2>
                <Link href="/blog" className="link">
                  <span>View All</span>
                  <ArrowRight className="ico ico--sm" aria-hidden="true" />
                </Link>
              </div>

              <div className="post-grid">
                {relatedArticles.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/blog/${rel.slug}`}
                    className="post"
                  >
                    {rel.cover_image && (
                      <div className="post__media">
                        <img
                          src={rel.cover_image}
                          alt={rel.title}
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="post__body">
                      {rel.category && (
                        <span className="badge">{rel.category.name}</span>
                      )}
                      <h3 className="post__title">{rel.title}</h3>
                    </div>

                    <div className="post__foot">
                      <span>{formatBlogDate(rel.published_at)}</span>
                      <span>{rel.reading_time || 3} min</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Back to Blog Hub Button */}
          <div className="pager">
            <Link href="/blog" className="btn btn--ink btn--sm">
              <ArrowLeft className="ico ico--sm" aria-hidden="true" />
              <span>Back to Blog Hub</span>
            </Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
