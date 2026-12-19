"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Eye,
  CheckCircle2,
  X,
  Loader2,
  Sparkles,
  Settings,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import TablePagination from "@/app/admin/components/table-pagination";
import { clientCache } from "@/lib/client-cache";

interface DataDetailItem {
  id: number;
  id_category: number;
  conteks: string;
  create_at: string;
  update_at: string;
  category?: {
    id: number;
    name: string;
    slug: string;
    platform?: {
      id: number;
      name: string;
    };
  };
}

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

export default function DataDetailPage() {
  const { toast } = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [items, setItems] = useState<DataDetailItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search input with 300ms debounce
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal Preview
  const [previewItem, setPreviewItem] = useState<DataDetailItem | null>(null);

  // Modal Delete
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: number | null;
    categoryName?: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    id: null,
    isDeleting: false,
  });

  // Modal Generate Gemini AI
  const [generateModal, setGenerateModal] = useState<{
    isOpen: boolean;
    dataDetailId: number | null;
    categoryId: number | null;
    categoryName: string;
    conteks: string;
    hasTitleTag: boolean;
    hasApiKey: boolean;
    totalServices: number;
    emptyDescServices: number;
    overwrite: boolean;
    limit: number;
    isLoadingStats: boolean;
    isGenerating: boolean;
    previewDesc: string | null;
    previewServiceName: string | null;
    results: Array<{ id: number; service_name: string; desc: string }> | null;
    error: string | null;
  }>({
    isOpen: false,
    dataDetailId: null,
    categoryId: null,
    categoryName: "",
    conteks: "",
    hasTitleTag: false,
    hasApiKey: true,
    totalServices: 0,
    emptyDescServices: 0,
    overwrite: false,
    limit: 10,
    isLoadingStats: false,
    isGenerating: false,
    previewDesc: null,
    previewServiceName: null,
    results: null,
    error: null,
  });

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchData = useCallback(
    async (isSilent = false) => {
      if (!isSilent) setIsLoading(true);
      else setIsRefreshing(true);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(itemsPerPage),
        });

        if (search.trim()) params.append("search", search.trim());
        if (selectedCategory !== "all") params.append("id_category", selectedCategory);

        const res = await fetch(`/api/admin/data-detail?${params.toString()}`, {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
        });
        const json = await res.json();

        if (json.success) {
          setItems(json.data || []);
          setTotalPages(json.pagination?.totalPages || 1);
          setTotalCount(json.pagination?.total || 0);
        } else {
          toastRef.current.error("Failed to Load", json.message || "Failed to load data details");
        }
      } catch (err) {
        console.error(err);
        toastRef.current.error("Network Error", "Unable to connect to server");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, search, selectedCategory, itemsPerPage]
  );

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/category");
        const json = await res.json();
        if (json.success && json.data) {
          setCategories(json.data);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadCategories();
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/data-detail/${deleteModal.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success("Deleted", "Data detail deleted successfully.");
        setDeleteModal({ isOpen: false, id: null, isDeleting: false });
        fetchData(true);
      } else {
        toast.error("Failed to Delete", json.message || "Failed to delete data detail");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "An error occurred while deleting data");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  // Open Generate Modal
  const handleOpenGenerate = async (item?: DataDetailItem | null) => {
    const targetItem = item || (items.length > 0 ? items[0] : null);

    if (!targetItem) {
      toast.error("Notice", "No data details found. Please create a data detail first.");
      return;
    }

    const hasTitle =
      targetItem.conteks.includes("{title}") ||
      targetItem.conteks.includes("{judul}") ||
      targetItem.conteks.includes("{TITLE}");

    setGenerateModal({
      isOpen: true,
      dataDetailId: targetItem.id,
      categoryId: targetItem.id_category,
      categoryName: targetItem.category?.name || "Category",
      conteks: targetItem.conteks,
      hasTitleTag: hasTitle,
      hasApiKey: true,
      totalServices: 0,
      emptyDescServices: 0,
      overwrite: false,
      limit: 10,
      isLoadingStats: true,
      isGenerating: false,
      previewDesc: null,
      previewServiceName: null,
      results: null,
      error: null,
    });

    try {
      const res = await fetch(`/api/admin/data-detail/generate?data_detail_id=${targetItem.id}`);
      const json = await res.json();
      if (json.success) {
        setGenerateModal((prev) => ({
          ...prev,
          isLoadingStats: false,
          hasApiKey: json.hasApiKey ?? true,
          totalServices: json.totalServices ?? 0,
          emptyDescServices: json.emptyDescServices ?? 0,
        }));
      } else {
        setGenerateModal((prev) => ({
          ...prev,
          isLoadingStats: false,
          error: json.message,
        }));
      }
    } catch (err) {
      console.error(err);
      setGenerateModal((prev) => ({
        ...prev,
        isLoadingStats: false,
      }));
    }
  };

  // Run Generate with Gemini AI
  const handleRunGenerate = async (previewOnly = false) => {
    if (!generateModal.dataDetailId) return;

    setGenerateModal((prev) => ({
      ...prev,
      isGenerating: true,
      error: null,
    }));

    try {
      const res = await fetch("/api/admin/data-detail/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data_detail_id: generateModal.dataDetailId,
          id_category: generateModal.categoryId,
          overwrite: generateModal.overwrite,
          limit: generateModal.limit,
          preview_only: previewOnly,
        }),
      });

      const json = await res.json();

      if (json.success) {
        if (previewOnly) {
          const sample = json.updatedServices?.[0];
          setGenerateModal((prev) => ({
            ...prev,
            isGenerating: false,
            previewDesc: sample?.desc || "Unable to generate preview",
            previewServiceName: sample?.service_name || "Sample Service",
          }));
          toast.success("Preview Ready", "Sample AI description generated in English.");
        } else {
          clientCache.invalidate("/api/admin/service");
          setGenerateModal((prev) => ({
            ...prev,
            isGenerating: false,
            results: json.updatedServices || [],
            emptyDescServices: Math.max(0, prev.emptyDescServices - (json.count || 0)),
          }));
          toast.success(
            "Generation Complete",
            `Successfully generated descriptions for ${json.count || 0} services.`
          );
        }
      } else {
        setGenerateModal((prev) => ({
          ...prev,
          isGenerating: false,
          error: json.message || "Failed to process description generation",
        }));
        toast.error("Generation Failed", json.message || "An error occurred");
      }
    } catch (err) {
      console.error(err);
      setGenerateModal((prev) => ({
        ...prev,
        isGenerating: false,
        error: "Network error when connecting to Gemini AI",
      }));
      toast.error("Network Error", "Unable to connect to server");
    }
  };

  return (
    <div className="space-y-5">
      {/* Main Table */}
      <section className="adm-tablecard" aria-label="Data Detail">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Data Detail</h2>
            <span className="adm-tablecard__count">{totalCount}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
            <Link href="/admin/data-detail/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>Add Data Detail</span>
            </Link>
          </div>
        </div>

        {/* Tier 2: Quick Actions */}
        <div className="adm-quickbar">
          <div className="adm-quickbar__inner">
            <span className="adm-quickbar__label">Aksi Cepat</span>
            <button
              type="button"
              onClick={() => handleOpenGenerate(null)}
              className="adm-btn adm-btn--xsm"
              title="Generate SMM service descriptions using Gemini AI"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate AI Descriptions</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter data detail">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{totalCount}</span>
            </button>
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="adm-select-sm"
              aria-label="Filter kategori"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search context or category..."
                aria-label="Cari data detail"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Loading data details...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <FileText />
              </span>
              <b>No data details found</b>
              <p>
                Click Add Data Detail to create one, or adjust your search and category filter.
              </p>
            </div>
          ) : (
            <table className="adm-table">
            <thead>
              <tr>
                <th className="w-16">ID</th>
                <th className="w-52">Category</th>
                <th>Context (conteks)</th>
                <th className="w-40">Updated At</th>
                <th className="w-36 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="font-medium">
              {items.map((item) => {
                  const hasTitle =
                    item.conteks.includes("{title}") ||
                    item.conteks.includes("{judul}") ||
                    item.conteks.includes("{TITLE}");

                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="font-bold text-zinc-900 font-mono">
                        #{item.id}
                      </td>
                      <td className="">
                        <div className="font-bold text-zinc-900">
                          {item.category?.name || `Category #${item.id_category}`}
                        </div>
                        {item.category?.platform?.name && (
                          <span className="inline-block px-2 py-0.5 mt-0.5 rounded-md text-[10px] font-bold bg-zinc-100 text-zinc-600">
                            {item.category.platform.name}
                          </span>
                        )}
                      </td>
                      <td className="max-w-md">
                        <div className="line-clamp-2 text-xs text-zinc-600 font-mono bg-zinc-50 p-2 rounded-lg border border-[#f0f0f2]">
                          {item.conteks}
                        </div>
                        {hasTitle && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Sparkles className="w-3 h-3 text-zinc-900" />
                            <span>Supports {"{title}"} Tag</span>
                          </span>
                        )}
                      </td>
                      <td className="text-xs text-zinc-500 font-mono">
                        {new Date(item.update_at).toLocaleDateString("en-US", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenGenerate(item)}
                            className="adm-iconbtn"
                            title="Generate Service Descriptions with Gemini AI"
                            aria-label={`Generate deskripsi untuk data detail #${item.id}`}
                          >
                            <Sparkles />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="adm-iconbtn"
                            title="View Context Details"
                            aria-label={`Lihat context data detail #${item.id}`}
                          >
                            <Eye />
                          </button>
                          <Link
                            href={`/admin/data-detail/${item.id}/edit`}
                            className="adm-iconbtn"
                            title="Edit Data Detail"
                            aria-label={`Edit data detail #${item.id}`}
                          >
                            <Edit />
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteModal({
                                isOpen: true,
                                id: item.id,
                                categoryName: item.category?.name,
                                isDeleting: false,
                              })
                            }
                            className="adm-iconbtn adm-iconbtn--danger"
                            title="Delete Data Detail"
                            aria-label={`Hapus data detail #${item.id}`}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
            </table>
          )}
        </div>

        <TablePagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalCount}
          itemsPerPage={itemsPerPage}
          onPageChange={setPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setPage(1);
          }}
        />
      </section>

      {/* Modal Preview Context */}
      {previewItem && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-2xl w-full overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <div>
                <h3 className="adm-modal-title">
                  Data Detail Context #{previewItem.id}
                </h3>
                <span className="adm-modal-sub font-semibold text-emerald-700">
                  {previewItem.category?.name}
                </span>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <div className="adm-modal-body">
              <div className="adm-codeblock max-h-[60vh] overflow-y-auto">
                {previewItem.conteks}
              </div>
            </div>

            <div className="adm-modal-foot adm-modal-foot--end">
              <button
                onClick={() => setPreviewItem(null)}
                className="adm-btn adm-btn--sm"
              >
                Close
              </button>
              <Link
                href={`/admin/data-detail/${previewItem.id}/edit`}
                className="adm-btn adm-btn--sm adm-btn--primary"
              >
                Edit Context
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Modal Generate Gemini AI */}
      {generateModal.isOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="adm-modal-head adm-modal-head--center sticky top-0 z-10 bg-white">
              <div className="flex items-center gap-3">
                <span className="adm-modal-head__icon">
                  <Sparkles />
                </span>
                <div>
                  <h3 className="adm-modal-title">
                    Generate Service Descriptions (Gemini AI)
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-bold text-emerald-700">
                      Category: {generateModal.categoryName}
                    </span>
                    <span className="adm-tag adm-tag--paid">
                      Strict Data Fidelity
                    </span>
                  </div>
                  <span className="block text-[11px] text-zinc-500 font-normal mt-0.5">
                    Refill &amp; Instant hanya akan disertakan jika tertera di nama masing-masing layanan.
                  </span>
                </div>
              </div>
              <button
                onClick={() =>
                  setGenerateModal((prev) => ({
                    ...prev,
                    isOpen: false,
                    previewDesc: null,
                    results: null,
                  }))
                }
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <div className="adm-modal-body">
            {/* Warning if API Key missing */}
            {!generateModal.hasApiKey && (
              <div className="adm-notice adm-notice--warning items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Gemini API Key Required:</span>
                    <p className="mt-0.5 text-amber-700">
                      Please enter your Google Gemini API Key in System Settings before generating descriptions.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/setting"
                  target="_blank"
                  className="adm-btn adm-btn--sm adm-btn--primary shrink-0"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Open Settings</span>
                </Link>
              </div>
            )}

            {/* Error Message if any */}
            {generateModal.error && (
              <div className="adm-notice adm-notice--danger">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{generateModal.error}</span>
              </div>
            )}

            {/* Context & Tag Info */}
            <div className="adm-subcard gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-700 uppercase tracking-wider">
                  Reference Context Template:
                </span>
                {generateModal.hasTitleTag ? (
                  <span className="adm-tag adm-tag--paid">
                    <Sparkles className="w-3 h-3 text-zinc-900" />
                    <span>{"{title}"} Tag Active</span>
                  </span>
                ) : (
                  <span className="adm-tag">
                    Standard Template
                  </span>
                )}
              </div>
              <p className="adm-codeblock line-clamp-3">
                {generateModal.conteks}
              </p>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="adm-subcard p-3.5">
                <span className="text-[11px] font-bold text-zinc-400 uppercase">
                  Total Category Services
                </span>
                <div className="text-lg font-black text-zinc-900 mt-0.5">
                  {generateModal.isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-900" />
                  ) : (
                    `${generateModal.totalServices} Services`
                  )}
                </div>
              </div>

              <div className="adm-notice adm-notice--success flex-col items-start gap-1">
                <span className="text-[11px] font-bold text-emerald-800 uppercase">
                  Empty Descriptions
                </span>
                <div className="text-lg font-black text-emerald-700 mt-0.5">
                  {generateModal.isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-900" />
                  ) : (
                    `${generateModal.emptyDescServices} Services`
                  )}
                </div>
              </div>
            </div>

            {/* Generation Options */}
            <div className="space-y-3 pt-1">
              <label className="adm-subcard flex-row items-center p-3 gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!generateModal.overwrite}
                  onChange={(e) =>
                    setGenerateModal((prev) => ({
                      ...prev,
                      overwrite: !e.target.checked,
                    }))
                  }
                  className="adm-check"
                />
                <span className="text-xs font-bold text-zinc-800">
                  Only populate services with empty descriptions (Recommended)
                </span>
              </label>

              <div className="adm-subcard flex-row items-center justify-between p-3 gap-3">
                <div>
                  <span className="text-xs font-bold text-zinc-800">
                    Batch Processing Limit:
                  </span>
                  <p className="text-[11px] text-zinc-500">
                    Number of services processed per batch request
                  </p>
                </div>
                <select
                  value={generateModal.limit}
                  onChange={(e) =>
                    setGenerateModal((prev) => ({
                      ...prev,
                      limit: Number(e.target.value),
                    }))
                  }
                  className="adm-select adm-select-sm"
                >
                  <option value={5}>5 Services</option>
                  <option value={10}>10 Services</option>
                  <option value={20}>20 Services</option>
                  <option value={50}>50 Services</option>
                </select>
              </div>
            </div>

            {/* Single Service Preview Section */}
            {generateModal.previewDesc && (
              <div className="adm-notice adm-notice--success flex-col items-stretch gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900" />
                    <span>Gemini AI English Preview: {generateModal.previewServiceName}</span>
                  </span>
                </div>
                <div className="adm-codeblock bg-white max-h-48 overflow-y-auto">
                  {generateModal.previewDesc}
                </div>
              </div>
            )}

            {/* Finished Results List */}
            {generateModal.results && generateModal.results.length > 0 && (
              <div className="adm-notice adm-notice--success flex-col items-stretch gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900" />
                    <span>
                      Successfully Generated {generateModal.results.length} Services:
                    </span>
                  </span>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {generateModal.results.map((res) => (
                    <div
                      key={res.id}
                      className="adm-subcard p-2.5 gap-1 bg-white"
                    >
                      <div className="font-bold text-zinc-900 font-mono">
                        #{res.id} {res.service_name}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-600 line-clamp-2">
                        {res.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            </div>

            {/* Modal Actions */}
            <div className="adm-modal-foot">
              <button
                type="button"
                disabled={generateModal.isGenerating}
                onClick={() => handleRunGenerate(true)}
                className="adm-btn adm-btn--sm"
              >
                {generateModal.isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-900" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>Preview AI Sample</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setGenerateModal((prev) => ({
                      ...prev,
                      isOpen: false,
                      previewDesc: null,
                      results: null,
                    }))
                  }
                  className="adm-btn adm-btn--ghost"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={
                    generateModal.isGenerating ||
                    !generateModal.hasApiKey ||
                    (generateModal.emptyDescServices === 0 && !generateModal.overwrite)
                  }
                  onClick={() => handleRunGenerate(false)}
                  className="adm-btn adm-btn--primary"
                >
                  {generateModal.isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating with AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Start Generating</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Delete Confirmation */}
      {deleteModal.isOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-sm w-full overflow-hidden">
            <div className="adm-modal-body">
              <span className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </span>
              <div>
                <h3 className="adm-modal-title">Delete Data Detail?</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Data detail #{deleteModal.id} ({deleteModal.categoryName || "Category"}) will be permanently removed from the database.
                </p>
              </div>
            </div>
            <div className="adm-modal-foot adm-modal-foot--end">
              <button
                type="button"
                disabled={deleteModal.isDeleting}
                onClick={() => setDeleteModal({ isOpen: false, id: null, isDeleting: false })}
                className="adm-btn adm-btn--sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteModal.isDeleting}
                onClick={handleDelete}
                className="adm-btn adm-btn--danger-solid"
              >
                {deleteModal.isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Yes, Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
