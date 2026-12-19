"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  LayoutGrid,
  Plus,
  FolderTree,
  Search,
  ExternalLink,
  Edit,
  Trash2,
  Eye,
  Clock,
  Star,
  RefreshCw,
  Loader2,
} from "lucide-react";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";
import { formatBlogDate, getCategoryBadgeClass } from "@/lib/blog-utils";

export default function AdminBlogPage() {
  const { toast } = useToast();

  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    totalViews: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & 4x4 Pagination (default 16 items per page = 4 rows x 4 columns)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: number | null;
    title: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    id: null,
    title: "",
    isDeleting: false,
  });

  // Load categories for filter dropdown
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/blog/category");
        const json = await res.json();
        if (json.success && json.data) {
          setCategories(json.data);
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
    }
    loadCategories();
  }, []);

  // Fetch articles
  const fetchArticles = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        status: statusFilter,
        category_id: categoryFilter,
        search,
      });

      const res = await fetch(`/api/admin/blog/article?${query.toString()}`);
      const json = await res.json();

      if (json.success) {
        setArticles(json.data || []);
        if (json.pagination) {
          setTotalItems(json.pagination.total);
          setTotalPages(json.pagination.totalPages);
        }
        if (json.stats) {
          setStats(json.stats);
        }
      } else {
        toast.error("Failed to load articles", json.message || "An error occurred.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "Unable to connect to the server.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [currentPage, itemsPerPage, statusFilter, categoryFilter, search, toast]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  // Quick Toggle Featured
  const handleToggleFeatured = async (id: number, currentFeatured: boolean) => {
    try {
      const res = await fetch(`/api/admin/blog/article/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_featured: !currentFeatured }),
      });
      const json = await res.json();
      if (json.success) {
        setArticles((prev) =>
          prev.map((a) => (a.id === id ? { ...a, is_featured: !currentFeatured } : a))
        );
        toast.success(
          "Featured Status Updated",
          !currentFeatured ? "Article pinned as Featured." : "Featured pin removed."
        );
      }
    } catch (err) {
      toast.error("Error", "Failed to update featured status.");
    }
  };

  // Quick Toggle Status (Publish / Draft)
  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch(`/api/admin/blog/article/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setArticles((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a))
        );
        if (nextStatus === "PUBLISHED") {
          setStats((prev) => ({
            ...prev,
            published: prev.published + 1,
            draft: Math.max(0, prev.draft - 1),
          }));
        } else {
          setStats((prev) => ({
            ...prev,
            published: Math.max(0, prev.published - 1),
            draft: prev.draft + 1,
          }));
        }
        toast.success(
          "Status Updated",
          nextStatus === "PUBLISHED"
            ? "Article has been published."
            : "Article changed to draft."
        );
      }
    } catch (err) {
      toast.error("Error", "Failed to toggle publication status.");
    }
  };

  // Delete Article Confirmation
  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/blog/article/${deleteModal.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success(
          "Article Deleted",
          `Article "${deleteModal.title}" was successfully deleted.`
        );
        setArticles((prev) => prev.filter((a) => a.id !== deleteModal.id));
        setDeleteModal({ isOpen: false, id: null, title: "", isDeleting: false });
        fetchArticles();
      } else {
        toast.error("Failed to Delete", json.message || "Failed to delete article.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      toast.error("Network Error", "An error occurred while deleting.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  return (
    <div className="space-y-5 pb-12">
      <div className="adm-pagehead">
        <div>
          <h1 className="adm-pagehead__title">Blog Articles</h1>
          <p className="adm-pagehead__sub">
            Kelola artikel, kategori, dan status publikasi blog dalam tampilan grid.
          </p>
        </div>
        <div className="adm-pagehead__actions">
          <Link href="/admin/blog/category" className="adm-btn adm-btn--sm">
            <FolderTree className="w-3.5 h-3.5" />
            <span>Categories</span>
          </Link>
          <Link
            href="/admin/blog/article"
            className="adm-btn adm-btn--sm"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Table View</span>
          </Link>
          <Link
            href="/blog"
            target="_blank"
            className="adm-btn adm-btn--sm"
            title="Open live public blog in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Public Blog</span>
          </Link>
          <Link href="/admin/blog/article/create" className="adm-btn adm-btn--sm adm-btn--primary">
            <Plus className="w-3.5 h-3.5" />
            <span>Create Article</span>
          </Link>
        </div>
      </div>

      <section className="adm-tablecard" aria-label="Daftar Artikel Blog">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Article Grid</h2>
            <span className="adm-tablecard__count">{totalItems}</span>
          </div>
          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={fetchArticles}
              disabled={isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh list"
              aria-label="Refresh list"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter status artikel">
            {[
              { key: "ALL", label: "Semua" },
              { key: "PUBLISHED", label: "Published" },
              { key: "DRAFT", label: "Draft" },
              { key: "ARCHIVED", label: "Archived" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setCurrentPage(1);
                }}
                className={`adm-tab ${statusFilter === tab.key ? "is-active" : ""}`}
              >
                <span>{tab.label}</span>
                {tab.key === "ALL" && <span className="adm-tab__count">{totalItems}</span>}
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="adm-select-sm"
              aria-label="Filter kategori"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                placeholder="Search articles by title, slug, or keywords..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Cari artikel"
              />
            </div>
          </div>
        </div>

        {/* 4x4 Articles Card Grid */}
        {isLoading ? (
          <div className="adm-tablecard__state">
            <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
            <p>Loading articles...</p>
          </div>
        ) : articles.length === 0 ? (
          <div className="adm-tablecard__state">
            <span className="adm-tablecard__state-icon">
              <BookOpen />
            </span>
            <b>No articles found</b>
            <p>No articles match your search keywords or filter criteria.</p>
            <Link href="/admin/blog/article/create" className="adm-btn adm-btn--sm adm-btn--primary mt-2">
              <Plus className="w-4 h-4" />
              <span>Create New Article</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {articles.map((art) => (
              <div
                key={art.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#e4e4e7] bg-white shadow-xs transition-all duration-200 hover:border-zinc-300 hover:shadow-md"
              >
                {/* Card Top: Cover Image & Badges */}
                <div>
                  <div className="relative aspect-video w-full overflow-hidden bg-zinc-100">
                    <img
                      src={
                        art.cover_image ||
                        "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80"
                      }
                      alt={art.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Top Badges Overlay */}
                    <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-1.5">
                      {art.category ? (
                        <span
                          className={`pointer-events-auto rounded-md px-2 py-0.5 text-[10px] font-semibold shadow-xs ${getCategoryBadgeClass(
                            art.category.color
                          )}`}
                        >
                          {art.category.name}
                        </span>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(art.id, art.is_featured)}
                        className={`pointer-events-auto rounded-lg p-1.5 shadow-xs backdrop-blur-md transition-transform active:scale-90 ${
                          art.is_featured
                            ? "bg-amber-400 text-zinc-900 hover:bg-amber-300"
                            : "bg-zinc-900/60 text-white/80 hover:bg-zinc-900/80 hover:text-amber-300"
                        }`}
                        title={art.is_featured ? "Featured active (click to unpin)" : "Mark as featured"}
                      >
                        <Star className={`w-3.5 h-3.5 ${art.is_featured ? "fill-zinc-900" : ""}`} />
                      </button>
                    </div>

                    {/* Status Pill Toggle */}
                    <div className="absolute bottom-2.5 right-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(art.id, art.status)}
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold shadow-sm transition-all ${
                          art.status === "PUBLISHED"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                        title="Click to toggle Published / Draft status"
                      >
                        {art.status === "PUBLISHED" ? "Published" : "Draft"}
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="space-y-2 p-4">
                    <Link
                      href={`/admin/blog/article/${art.id}/edit`}
                      className="line-clamp-2 block text-sm font-semibold leading-snug text-zinc-900 transition-colors hover:text-zinc-700"
                    >
                      {art.title}
                    </Link>

                    <p className="truncate font-mono text-[11px] text-zinc-400">
                      /{art.slug}
                    </p>

                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {art.excerpt || "No excerpt summary provided."}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between border-t border-[#f0f0f2] bg-[#fafafa] px-4 py-3 text-xs text-zinc-500">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="flex items-center gap-1 font-medium text-zinc-600">
                      <Eye className="w-3 h-3 text-zinc-400" />
                      <span>{art.views || 0}</span>
                    </span>
                    <span className="text-zinc-300">•</span>
                    <span className="flex items-center gap-1 text-zinc-400">
                      <Clock className="w-3 h-3" />
                      <span>{art.reading_time || 3}m</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {art.status === "PUBLISHED" && (
                      <Link
                        href={`/blog/${art.slug}`}
                        target="_blank"
                        className="adm-iconbtn"
                        title="View live post"
                      >
                        <ExternalLink />
                      </Link>
                    )}
                    <Link
                      href={`/admin/blog/article/${art.id}/edit`}
                      className="adm-iconbtn"
                      title="Edit article"
                    >
                      <Edit />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteModal({
                          isOpen: true,
                          id: art.id,
                          title: art.title,
                          isDeleting: false,
                        })
                      }
                      className="adm-iconbtn adm-iconbtn--danger"
                      title="Delete article"
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={totalItems}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 16, 24, 32]}
        />
      </section>

      {/* 7. Delete Confirmation Modal (In English) */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Blog Article"
        message={`Are you sure you want to delete "${deleteModal.title}"? This action is permanent and cannot be undone.`}
        confirmText="Delete Article"
        cancelText="Cancel"
        isLoading={deleteModal.isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: "", isDeleting: false })}
      />
    </div>
  );
}
