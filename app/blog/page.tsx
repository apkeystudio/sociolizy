import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ChevronRight,
  Clock,
  ArrowRight,
  ChevronLeft,
  FileQuestion,
  Home,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { prisma } from "@/lib/prisma";
import { formatBlogDate } from "@/lib/blog-utils";
import BlogFilterBar from "./components/blog-filter-bar";

export const metadata: Metadata = {
  title: {
    absolute: "Blog Articles & Guides | Sociolizy",
  },
  description:
    "Explore the latest articles, growth guides, and social media tips from the Sociolizy team.",
  keywords: [
    "smm blog",
    "smm panel guide",
    "instagram tips",
    "tiktok algorithm",
    "smm reseller business",
    "sociolizy blog",
  ],
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Blog Articles & Guides | Sociolizy",
    description:
      "Explore the latest articles, growth guides, and social media tips from the Sociolizy team.",
    url: "https://www.sociolizy.com/blog",
    siteName: "Sociolizy",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Sociolizy Blog",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog Articles & Guides | Sociolizy",
    description: "Explore the latest articles, growth guides, and social media tips.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

interface BlogPageProps {
  searchParams?: Promise<{
    category?: string;
    search?: string;
    page?: string;
  }>;
}

export default async function BlogIndexPage(props: BlogPageProps) {
  await connection();
  const searchParams = (await props.searchParams) || {};
  const currentCategory = searchParams.category || "";
  const currentSearch = searchParams.search || "";
  const currentPage = Math.max(1, parseInt(searchParams.page || "1"));
  const limit = 16; // 4x4 Grid
  const skip = (currentPage - 1) * limit;

  // Build where conditions
  const where: any = {
    status: "PUBLISHED",
  };

  if (currentCategory && currentCategory !== "all") {
    where.category = {
      slug: currentCategory,
    };
  }

  if (currentSearch.trim()) {
    where.OR = [
      { title: { contains: currentSearch.trim(), mode: "insensitive" } },
      { excerpt: { contains: currentSearch.trim(), mode: "insensitive" } },
      { tags: { contains: currentSearch.trim(), mode: "insensitive" } },
    ];
  }

  // Fetch data
  const [categories, articles, totalArticles] = await Promise.all([
    prisma.blogCategory.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        color: true,
        _count: {
          select: {
            articles: {
              where: { status: "PUBLISHED" },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    }),

    prisma.blogArticle.findMany({
      where,
      select: {
        id: true,
        uuid: true,
        title: true,
        slug: true,
        excerpt: true,
        cover_image: true,
        author_name: true,
        reading_time: true,
        views: true,
        published_at: true,
        create_at: true,
        is_featured: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            color: true,
          },
        },
      },
      orderBy: [{ is_featured: "desc" }, { published_at: "desc" }],
      skip,
      take: limit,
    }),

    prisma.blogArticle.count({ where }),
  ]);

  const totalPages = Math.ceil(totalArticles / limit) || 1;

  // Helper to generate pagination links
  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (currentCategory && currentCategory !== "all") {
      params.set("category", currentCategory);
    }
    if (currentSearch) {
      params.set("search", currentSearch);
    }
    if (pageNumber > 1) {
      params.set("page", String(pageNumber));
    }
    const str = params.toString();
    return str ? `/blog?${str}` : "/blog";
  };

  const statusLine = currentSearch
    ? `Search results for "${currentSearch}"`
    : currentCategory && currentCategory !== "all"
    ? `Category: ${
        categories.find((c) => c.slug === currentCategory)?.name || currentCategory
      }`
    : `Showing ${articles.length} of ${totalArticles} articles`;

  return (
    <SiteShell
      hero={
        <section className="pg-head" aria-labelledby="blog-title">
          <div className="container pg-head__in">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link href="/">
                <Home className="ico ico--sm" aria-hidden="true" />
                <span>Home</span>
              </Link>
              <ChevronRight className="ico ico--sm" aria-hidden="true" />
              <span className="crumbs__here" aria-current="page">
                Blog
              </span>
            </nav>

            <p className="kicker">Blog Articles &amp; Guides</p>

            <h1 id="blog-title">Blog</h1>

            <p className="lead">{statusLine}</p>
          </div>
        </section>
      }
    >
      <div className="pg-body">
        <div className="container flow flow--xl">
          {/* Filter Bar */}
          <section className="pg-section" aria-label="Blog filters">
            <BlogFilterBar
              categories={categories}
              currentCategory={currentCategory}
              currentSearch={currentSearch}
            />
          </section>

          {/* Articles Grid (4x4) */}
          <section className="pg-section" aria-label="Articles">
            {articles.length === 0 ? (
              <div className="card">
                <div className="empty">
                  <span className="empty__mark">
                    <FileQuestion className="ico ico--lg" aria-hidden="true" />
                  </span>
                  <h3>No Articles Found</h3>
                  <p>
                    No articles match your search or selected category filter.
                  </p>
                  <Link href="/blog" className="btn btn--ink btn--sm">
                    Clear Filters
                  </Link>
                </div>
              </div>
            ) : (
              <div className="post-grid">
                {articles.map((art) => (
                  <article key={art.id} className="post">
                    <div>
                      {/* Thumbnail Image */}
                      <Link
                        href={`/blog/${art.slug}`}
                        className="post__media"
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        <img
                          src={
                            art.cover_image ||
                            "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80"
                          }
                          alt={art.title}
                          loading="lazy"
                        />
                      </Link>

                      {/* Article Content */}
                      <div className="post__body">
                        <div className="post__meta">
                          {art.category ? (
                            <Link
                              href={`/blog?category=${art.category.slug}`}
                              className="badge"
                            >
                              {art.category.name}
                            </Link>
                          ) : (
                            <span className="badge badge--plain">-</span>
                          )}

                          <span>
                            <Clock className="ico ico--sm" aria-hidden="true" />
                            <span>{art.reading_time || 3}m</span>
                          </span>
                        </div>

                        <h2 className="post__title">
                          <Link href={`/blog/${art.slug}`}>{art.title}</Link>
                        </h2>

                        <p className="post__excerpt">{art.excerpt}</p>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="post__foot">
                      <span>{formatBlogDate(art.published_at || art.create_at)}</span>

                      <Link href={`/blog/${art.slug}`} className="post__more">
                        <span>Read</span>
                        <ArrowRight className="ico ico--sm" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <nav className="pg-section pager" aria-label="Article pages">
              {currentPage > 1 ? (
                <Link
                  href={createPageUrl(currentPage - 1)}
                  className="pager__btn"
                >
                  <ChevronLeft className="ico ico--sm" aria-hidden="true" />
                  <span>Previous</span>
                </Link>
              ) : (
                <span className="pager__btn" aria-disabled="true">
                  <ChevronLeft className="ico ico--sm" aria-hidden="true" />
                  <span>Previous</span>
                </span>
              )}

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => {
                const isCurrent = p === currentPage;
                return (
                  <Link
                    key={p}
                    href={createPageUrl(p)}
                    className="pager__btn"
                    aria-current={isCurrent ? "page" : undefined}
                    aria-label={`Page ${p}`}
                  >
                    {p}
                  </Link>
                );
              })}

              {currentPage < totalPages ? (
                <Link
                  href={createPageUrl(currentPage + 1)}
                  className="pager__btn"
                >
                  <span>Next</span>
                  <ChevronRight className="ico ico--sm" aria-hidden="true" />
                </Link>
              ) : (
                <span className="pager__btn" aria-disabled="true">
                  <span>Next</span>
                  <ChevronRight className="ico ico--sm" aria-hidden="true" />
                </span>
              )}
            </nav>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
