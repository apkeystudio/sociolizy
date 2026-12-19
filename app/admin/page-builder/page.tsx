"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  ExternalLink,
  Edit,
  Trash2,
  Eye,
  Layers,
  Sparkles,
  LayoutTemplate,
  RefreshCw,
  Loader2,
  Copy,
} from "lucide-react";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";
import { formatBlogDate } from "@/lib/blog-utils";

export default function AdminPageBuilderIndex() {
  const router = useRouter();
  const { toast } = useToast();

  const [pages, setPages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Delete Modal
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

  const fetchPages = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        status: statusFilter,
        search,
      });

      const res = await fetch(`/api/admin/page-builder?${query.toString()}`);
      const json = await res.json();

      if (json.success) {
        setPages(json.data || []);
        if (json.pagination) {
          setTotalItems(json.pagination.total);
          setTotalPages(json.pagination.totalPages);
        }
      } else {
        toast.error("Failed to load pages", json.message || "An error occurred.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "Unable to connect to the server.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [currentPage, itemsPerPage, statusFilter, search, toast]);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  // Toggle Publish Status
  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch(`/api/admin/page-builder/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setPages((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
        );
        toast.success(
          "Status Updated",
          nextStatus === "PUBLISHED"
            ? "Page is now live publicly!"
            : "Page changed to draft."
        );
      }
    } catch (err) {
      toast.error("Error", "Failed to update page status.");
    }
  };

  // Handle Delete Page
  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/page-builder/${deleteModal.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success("Deleted", `Page "${deleteModal.title}" was deleted.`);
        setPages((prev) => prev.filter((p) => p.id !== deleteModal.id));
        setDeleteModal({ isOpen: false, id: null, title: "", isDeleting: false });
        fetchPages();
      } else {
        toast.error("Delete Failed", json.message || "Could not delete page.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      toast.error("Network Error", "An error occurred.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  // Copy live URL helper
  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link Copied", `Copied: /${slug}`);
  };

  return (
    <div className="space-y-5 pb-12">
      <div className="adm-pagehead">
        <div>
          <h1 className="adm-pagehead__title">Page Builder</h1>
          <p className="adm-pagehead__sub">
            Kelola halaman kustom, landing page kampanye, dan direktori mitra dengan editor blok drag &amp; drop.
          </p>
        </div>
        <div className="adm-pagehead__actions">
          <Link
            href="/page/show"
            target="_blank"
            className="adm-btn adm-btn--sm"
            title="Open public pages index"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Public Pages</span>
          </Link>
          <Link href="/admin/page-builder/create" className="adm-btn adm-btn--sm adm-btn--primary">
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Page</span>
          </Link>
        </div>
      </div>

      <section className="adm-tablecard" aria-label="Daftar Halaman Kustom">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Custom Pages</h2>
            <span className="adm-tablecard__count">{totalItems}</span>
          </div>
          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={fetchPages}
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
          <div className="adm-tabs" role="tablist" aria-label="Filter status halaman">
            {[
              { key: "ALL", label: "Semua" },
              { key: "PUBLISHED", label: "Published" },
              { key: "DRAFT", label: "Draft" },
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
            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                placeholder="Search pages by title, slug, or keywords..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Cari halaman"
              />
            </div>
          </div>
        </div>

        {/* Pages Cards List */}
        {isLoading ? (
          <div className="adm-tablecard__state">
            <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
            <p>Loading custom pages...</p>
          </div>
        ) : pages.length === 0 ? (
          <div className="adm-tablecard__state">
            <span className="adm-tablecard__state-icon">
              <LayoutTemplate />
            </span>
            <b>No Custom Pages Created</b>
            <p>
              Start building custom landing pages, promotional campaigns, or partner directories with drag &amp; drop blocks.
            </p>
            <Link href="/admin/page-builder/create" className="adm-btn adm-btn--sm adm-btn--primary mt-2">
              <Plus className="w-4 h-4" />
              <span>Create First Page</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {pages.map((p) => {
              const blockCount = Array.isArray(p.blocks) ? p.blocks.length : 0;
              const isPublished = p.status === "PUBLISHED";

              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#e4e4e7] bg-white shadow-xs transition-all hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="space-y-3 p-5">
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(p.id, p.status)}
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-all cursor-pointer ${
                          isPublished
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                        title="Click to toggle status"
                      >
                        {isPublished ? "PUBLISHED" : "DRAFT"}
                      </button>

                      <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                        <Layers className="w-3.5 h-3.5" />
                        <span>{blockCount} blocks</span>
                      </div>
                    </div>

                    {/* Title & Slug */}
                    <div>
                      <Link
                        href={`/admin/page-builder/${p.id}/edit`}
                        className="block line-clamp-1 text-base font-semibold text-zinc-900 transition-colors hover:text-zinc-700"
                      >
                        {p.title}
                      </Link>

                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <span className="max-w-[200px] truncate font-mono font-medium text-zinc-600">
                          /{p.slug}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(p.slug)}
                          className="adm-iconbtn adm-iconbtn--xs"
                          title="Copy page URL"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {p.description || "Custom landing page with drag and drop builder blocks."}
                    </p>
                  </div>

                  {/* Footer Metadata & Actions */}
                  <div className="flex items-center justify-between border-t border-[#f0f0f2] bg-[#fafafa] px-5 py-3 text-xs text-zinc-500">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <Eye className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{p.views || 0} views</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {isPublished && (
                        <Link
                          href={`/${p.slug}`}
                          target="_blank"
                          className="adm-iconbtn"
                          title="View live public page"
                        >
                          <ExternalLink />
                        </Link>
                      )}

                      <Link
                        href={`/admin/page-builder/${p.id}/edit`}
                        className="adm-btn adm-btn--xsm adm-btn--primary"
                        title="Open visual drag-and-drop editor"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit Builder</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          setDeleteModal({
                            isOpen: true,
                            id: p.id,
                            title: p.title,
                            isDeleting: false,
                          })
                        }
                        className="adm-iconbtn adm-iconbtn--danger"
                        title="Delete page"
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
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
        />
      </section>

      {/* 6. Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Custom Page"
        message={`Are you sure you want to permanently delete "${deleteModal.title}"? This page will no longer be accessible at /${deleteModal.title.toLowerCase().replace(/\\s+/g, "-")}.`}
        confirmText="Delete Page"
        cancelText="Cancel"
        isLoading={deleteModal.isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: "", isDeleting: false })}
      />
    </div>
  );
}

