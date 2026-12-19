"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Edit,
  Trash2,
  ExternalLink,
  Eye,
  Star,
  Loader2,
  Filter,
  CheckCircle2,
  Clock,
  RefreshCw,
  FolderTree,
  LayoutGrid,
} from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { formatBlogDate, getCategoryBadgeClass } from "@/lib/blog-utils";

export default function AdminBlogArticleTablePage() {
  const { toast } = useToast();

  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Pagination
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

  // Load Categories for filter dropdown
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

  // Fetch Articles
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

  // Handle Quick Toggle Featured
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

  // Handle Quick Toggle Status (Publish / Draft)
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
        toast.success(
          "Status Updated",
          nextStatus === "PUBLISHED" ? "Article has been published." : "Article changed to draft."
        );
      }
    } catch (err) {
      toast.error("Error", "Failed to toggle publication status.");
    }
  };

  // Delete article confirmation
  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/blog/article/${deleteModal.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success("Article Deleted", `Article "${deleteModal.title}" was deleted.`);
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
    <div className="space-y-4 pb-12">
      {/* Main Table */}
      <section className="adm-tablecard" aria-label="Daftar Artikel Blog">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Article List</h2>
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
            <Link href="/admin/blog/article/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>New Article</span>
            </Link>
          </div>
        </div>

        {/* Tier 2: Quick Actions */}
        <div className="adm-quickbar">
          <div className="adm-quickbar__inner">
            <span className="adm-quickbar__label">Tampilan</span>
            <Link href="/admin/blog" className="adm-btn adm-btn--xsm">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>4x4 Grid View</span>
            </Link>
            <Link href="/admin/blog/category" className="adm-btn adm-btn--xsm">
              <FolderTree className="w-3.5 h-3.5" />
              <span>Categories</span>
            </Link>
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

            {(search || statusFilter !== "ALL" || categoryFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setCategoryFilter("ALL");
                  setCurrentPage(1);
                }}
                className="adm-btn adm-btn--sm adm-btn--ghost"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="adm-tablewrap">
        {isLoading ? (
          <div className="adm-tablecard__state">
            <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
            <p>Loading article list...</p>
          </div>
        ) : articles.length === 0 ? (
          <div className="adm-tablecard__state">
            <span className="adm-tablecard__state-icon">
              <FileText />
            </span>
            <b>No articles match your criteria</b>
            <p>Try adjusting your search keywords or status filter.</p>
          </div>
        ) : (
          <table className="adm-table">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Category</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Featured</th>
                  <th>Views</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((art) => (
                  <tr key={art.id}>
                    {/* Article title & cover */}
                    <td className="">
                      <div className="flex items-center gap-3">
                        {art.cover_image ? (
                          <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-zinc-100 border border-[#e4e4e7]">
                            <img
                              src={art.cover_image}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl shrink-0 bg-zinc-100 border border-[#e4e4e7] flex items-center justify-center text-zinc-900">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0 max-w-xs sm:max-w-md">
                          <Link
                            href={`/admin/blog/article/${art.id}/edit`}
                            className="font-bold text-zinc-900 hover:text-zinc-900 transition-colors line-clamp-1"
                          >
                            {art.title}
                          </Link>
                          <p className="text-[11px] text-zinc-400 font-mono truncate">
                            /{art.slug}
                          </p>
                          {art.tags && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {art.tags
                                .split(",")
                                .slice(0, 3)
                                .map((t: string, i: number) => (
                                  <span
                                    key={i}
                                    className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 text-zinc-500 font-medium"
                                  >
                                    #{t.trim()}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="whitespace-nowrap">
                      {art.category ? (
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${getCategoryBadgeClass(
                            art.category.color
                          )}`}
                        >
                          {art.category.name}
                        </span>
                      ) : (
                        <span className="text-zinc-400 text-xs italic">Uncategorized</span>
                      )}
                    </td>

                    {/* Status Pill Toggle */}
                    <td className="whitespace-nowrap text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(art.id, art.status)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          art.status === "PUBLISHED"
                            ? "bg-white text-zinc-700 border-[#e4e4e7] hover:bg-zinc-100"
                            : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                        }`}
                        title="Click to toggle status"
                      >
                        {art.status === "PUBLISHED" ? "Published" : "Draft"}
                      </button>
                    </td>

                    {/* Featured Star Toggle */}
                    <td className="whitespace-nowrap text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(art.id, art.is_featured)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          art.is_featured
                            ? "text-amber-500 bg-amber-50 hover:bg-amber-100"
                            : "text-zinc-300 hover:text-amber-400 hover:bg-zinc-50"
                        }`}
                        title={art.is_featured ? "Featured active (click to remove)" : "Mark as featured"}
                      >
                        <Star className={`w-4 h-4 ${art.is_featured ? "fill-amber-500" : ""}`} />
                      </button>
                    </td>

                    {/* Views */}
                    <td className="whitespace-nowrap font-medium text-zinc-600">
                      <div className="flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{art.views || 0}</span>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="whitespace-nowrap text-xs text-zinc-500">
                      {formatBlogDate(art.published_at || art.create_at)}
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {art.status === "PUBLISHED" && (
                          <Link
                            href={`/blog/${art.slug}`}
                            target="_blank"
                            className="adm-iconbtn"
                            title="View public post"
                            aria-label={`Lihat artikel ${art.title}`}
                          >
                            <ExternalLink />
                          </Link>
                        )}
                        <Link
                          href={`/admin/blog/article/${art.id}/edit`}
                          className="adm-iconbtn"
                          title="Edit article"
                          aria-label={`Edit artikel ${art.title}`}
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
                          aria-label={`Hapus artikel ${art.title}`}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        )}
        </div>

        {/* Pagination */}
        {totalItems > 0 && (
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
          />
        )}
      </section>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Blog Article"
        message={`Are you sure you want to delete "${deleteModal.title}"? This action cannot be undone.`}
        confirmText="Delete Article"
        cancelText="Cancel"
        isLoading={deleteModal.isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: "", isDeleting: false })}
      />
    </div>
  );
}
