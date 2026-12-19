"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  PackageCheck,
  Plus,
  Search,
  FileDown,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  FileText,
  X,
  Eye,
  Settings,
} from "lucide-react";

import TablePagination from "@/app/admin/components/table-pagination";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch, clientCache } from "@/lib/client-cache";

export default function AdminServicePage() {
  const { toast } = useToast();
  const {
    data: servicesData,
    isLoading,
    isRefreshing,
    refresh: fetchServices,
    mutate,
  } = useCachedFetch<any[]>("/api/admin/service", { ttlMs: 5_000 });

  const services = useMemo(() => servicesData || [], [servicesData]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Delete Confirmation Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: number | null;
    name: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    id: null,
    name: "",
    isDeleting: false,
  });

  // Multi-delete Selection State
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteModal, setBulkDeleteModal] = useState<{
    isOpen: boolean;
    isDeleting: boolean;
  }>({
    isOpen: false,
    isDeleting: false,
  });

  // AI Description Generation States
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [isBulkGenerating, setIsBulkGenerating] = useState(false);
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean;
    serviceName: string;
    desc: string;
  }>({
    isOpen: false,
    serviceName: "",
    desc: "",
  });

  // Modal Generate AI Semua Layanan
  const [generateAllModal, setGenerateAllModal] = useState<{
    isOpen: boolean;
    isLoadingStats: boolean;
    isGenerating: boolean;
    hasApiKey: boolean;
    totalServices: number;
    emptyDescServices: number;
    filledDescServices: number;
    categories: Array<{ id: number; name: string; total: number; empty: number }>;
    selectedCategory: string;
    onlyEmpty: boolean;
    limit: number;
    previewDesc: string | null;
    previewServiceName: string | null;
    results: Array<{ id: number; service_name: string; desc: string }> | null;
    error: string | null;
  }>({
    isOpen: false,
    isLoadingStats: false,
    isGenerating: false,
    hasApiKey: true,
    totalServices: 0,
    emptyDescServices: 0,
    filledDescServices: 0,
    categories: [],
    selectedCategory: "all",
    onlyEmpty: true,
    limit: 20,
    previewDesc: null,
    previewServiceName: null,
    results: null,
    error: null,
  });

  const handleGenerateSingle = async (service: any) => {
    setGeneratingId(service.id);
    try {
      const res = await fetch("/api/admin/service/generate-desc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: service.id,
          service_name: service.service_name,
          id_category: service.id_category,
          min: service.min,
          max: service.max,
          save_to_db: true,
        }),
      });
      const json = await res.json();
      if (json.success && json.description) {
        toast.success(
          "Deskripsi AI Berhasil",
          `Deskripsi untuk "${service.service_name}" berhasil dibuat dan disimpan.`
        );
        clientCache.invalidate("/api/admin/service");
        mutate((prev) =>
          prev
            ? prev.map((item: any) =>
              item.id === service.id ? { ...item, desc: json.description } : item
            )
            : []
        );
        fetchServices();
      } else {
        toast.error("Gagal Generate AI", json.message || "Gagal menghasilkan deskripsi.");
      }
    } catch (err: any) {
      toast.error("Kesalahan Jaringan", err?.message || "Terjadi kesalahan saat memanggil AI.");
    } finally {
      setGeneratingId(null);
    }
  };

  const handleBulkGenerate = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkGenerating(true);
    try {
      const res = await fetch("/api/admin/service/generate-desc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(
          "Generate AI Berhasil",
          json.message || `Berhasil menghasilkan deskripsi untuk ${json.count} layanan.`
        );
        clientCache.invalidate("/api/admin/service");
        if (Array.isArray(json.updated)) {
          const updatedMap = new Map<number, string>();
          json.updated.forEach((u: any) => updatedMap.set(u.id, u.desc));
          mutate((prev) =>
            prev
              ? prev.map((item: any) =>
                updatedMap.has(item.id)
                  ? { ...item, desc: updatedMap.get(item.id) }
                  : item
              )
              : []
          );
        }
        setSelectedIds(new Set());
        fetchServices();
      } else {
        toast.error("Gagal Bulk Generate", json.message || "Gagal menghasilkan deskripsi.");
      }
    } catch (err: any) {
      toast.error("Kesalahan Jaringan", err?.message || "Terjadi kesalahan.");
    } finally {
      setIsBulkGenerating(false);
    }
  };

  const handleOpenGenerateAllModal = async () => {
    setGenerateAllModal((prev) => ({
      ...prev,
      isOpen: true,
      isLoadingStats: true,
      previewDesc: null,
      results: null,
      error: null,
    }));

    try {
      const res = await fetch("/api/admin/service/generate-desc");
      const json = await res.json();
      if (json.success) {
        setGenerateAllModal((prev) => ({
          ...prev,
          isLoadingStats: false,
          hasApiKey: json.hasApiKey ?? true,
          totalServices: json.totalServices ?? 0,
          emptyDescServices: json.emptyDescServices ?? 0,
          filledDescServices: json.filledDescServices ?? 0,
          categories: json.categories || [],
        }));
      } else {
        setGenerateAllModal((prev) => ({
          ...prev,
          isLoadingStats: false,
          error: json.message || "Gagal memuat statistik",
        }));
      }
    } catch (err: any) {
      setGenerateAllModal((prev) => ({
        ...prev,
        isLoadingStats: false,
        error: "Gagal menghubungkan ke server",
      }));
    }
  };

  const handleRunGenerateAll = async (previewOnly = false) => {
    setGenerateAllModal((prev) => ({
      ...prev,
      isGenerating: true,
      error: null,
    }));

    try {
      const res = await fetch("/api/admin/service/generate-desc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generate_all: true,
          id_category:
            generateAllModal.selectedCategory !== "all"
              ? Number(generateAllModal.selectedCategory)
              : undefined,
          only_empty: generateAllModal.onlyEmpty,
          limit: generateAllModal.limit,
          preview_only: previewOnly,
        }),
      });

      const json = await res.json();

      if (json.success) {
        if (previewOnly) {
          const sample = json.updated?.[0];
          setGenerateAllModal((prev) => ({
            ...prev,
            isGenerating: false,
            previewDesc: sample?.desc || "Tidak dapat membuat pratinjau",
            previewServiceName: sample?.service_name || "Contoh Layanan",
          }));
          toast.success("Pratinjau Siap", "Contoh deskripsi AI berhasil dibuat.");
        } else {
          setGenerateAllModal((prev) => ({
            ...prev,
            isGenerating: false,
            results: json.updated || [],
            emptyDescServices: Math.max(0, prev.emptyDescServices - (json.count || 0)),
            filledDescServices: prev.filledDescServices + (json.count || 0),
          }));
          toast.success(
            "Generate AI Berhasil",
            `Berhasil menghasilkan deskripsi untuk ${json.count || 0} layanan.`
          );
          clientCache.invalidate("/api/admin/service");
          if (Array.isArray(json.updated) && json.updated.length > 0) {
            const updatedMap = new Map<number, string>();
            json.updated.forEach((u: any) => updatedMap.set(u.id, u.desc));
            mutate((prev) =>
              prev
                ? prev.map((item: any) =>
                  updatedMap.has(item.id)
                    ? { ...item, desc: updatedMap.get(item.id) }
                    : item
                )
                : []
            );
          }
          fetchServices();
        }
      } else {
        setGenerateAllModal((prev) => ({
          ...prev,
          isGenerating: false,
          error: json.message || "Gagal memproses generate deskripsi",
        }));
        toast.error("Gagal Generate AI", json.message || "Terjadi kesalahan.");
      }
    } catch (err: any) {
      setGenerateAllModal((prev) => ({
        ...prev,
        isGenerating: false,
        error: "Kesalahan jaringan saat memproses generate AI.",
      }));
      toast.error("Kesalahan Jaringan", err?.message || "Koneksi gagal.");
    }
  };

  const openDeleteModal = (id: number, name: string) => {
    setDeleteModal({
      isOpen: true,
      id,
      name,
      isDeleting: false,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/service/${deleteModal.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `Layanan "${deleteModal.name}" berhasil dihapus.`);
        mutate((prev) => (prev ? prev.filter((s: any) => s.id !== deleteModal.id) : []));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          if (deleteModal.id) next.delete(deleteModal.id);
          return next;
        });
        setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus layanan.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus data layanan.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = services.filter(
    (s) =>
      s.service_name.toLowerCase().includes(search.toLowerCase()) ||
      (s.category?.name && s.category.name.toLowerCase().includes(search.toLowerCase())) ||
      (s.api_provider?.name && s.api_provider.name.toLowerCase().includes(search.toLowerCase())) ||
      (s.api_provider?.uuid && s.api_provider.uuid.toLowerCase().includes(search.toLowerCase())) ||
      (s.service_id && String(s.service_id).toLowerCase().includes(search.toLowerCase())) ||
      (s.uuid && s.uuid.toLowerCase().includes(search.toLowerCase())) ||
      s.slug.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const isAllPageSelected = useMemo(() => {
    if (paginated.length === 0) return false;
    return paginated.every((s) => selectedIds.has(s.id));
  }, [paginated, selectedIds]);

  const toggleSelectAllPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllPageSelected) {
        paginated.forEach((s) => next.delete(s.id));
      } else {
        paginated.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const idsArray = Array.from(selectedIds);
      const res = await fetch("/api/admin/service", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: idsArray }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `${idsArray.length} layanan berhasil dihapus.`);
        mutate((prev) => (prev ? prev.filter((s: any) => !selectedIds.has(s.id)) : []));
        setSelectedIds(new Set());
        setBulkDeleteModal({ isOpen: false, isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus layanan.");
        setBulkDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus layanan terpilih.");
      setBulkDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Table */}
      <section className="adm-tablecard" aria-label="Daftar Layanan SMM">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Daftar Layanan SMM</h2>
            <span className="adm-tablecard__count">{services.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchServices()}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <Link href="/admin/service/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>Tambah Layanan</span>
            </Link>
          </div>
        </div>

        {/* Tier 2: Quick Actions */}
        <div className="adm-quickbar">
          <div className="adm-quickbar__inner">
            <span className="adm-quickbar__label">Aksi Cepat</span>
            <Link href="/admin/import" className="adm-btn adm-btn--xsm">
              <FileDown className="w-3.5 h-3.5" />
              <span>Import</span>
            </Link>
            <button
              type="button"
              onClick={handleOpenGenerateAllModal}
              className="adm-btn adm-btn--xsm"
              title="Generate deskripsi otomatis untuk semua layanan menggunakan Gemini AI"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate AI Semua</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter layanan">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{services.length}</span>
            </button>
          </div>

          <div className="adm-filterbar__tools">
            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari ID / layanan..."
                aria-label="Cari layanan"
              />
            </div>
          </div>
        </div>

        {/* Tier 4: Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="adm-bulkbar">
            <span className="adm-bulkbar__count">{selectedIds.size} layanan dipilih</span>
            <div className="adm-bulkbar__actions">
              <button
                type="button"
                onClick={handleBulkGenerate}
                disabled={isBulkGenerating}
                className="adm-bulk-btn"
                title="Generate deskripsi untuk semua layanan yang dipilih menggunakan AI berdasarkan judul"
              >
                {isBulkGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Deskripsi AI ({selectedIds.size})</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="adm-bulk-btn"
              >
                Batal Pilih
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleteModal({ isOpen: true, isDeleting: false })}
                className="adm-bulk-btn adm-bulk-btn--danger"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Terpilih ({selectedIds.size})</span>
              </button>
            </div>
          </div>
        )}

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data layanan...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <PackageCheck />
              </span>
              <b>Belum ada layanan</b>
              <p>
                Tambahkan layanan manual atau gunakan fitur Import Otomatis untuk menyinkronkan ribuan layanan provider.
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th className="w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAllPage}
                      title="Pilih semua di halaman ini"
                      className="adm-check"
                    />
                  </th>
                  <th>ID</th>
                  <th>Nama Layanan</th>
                  <th>Kategori &amp; Platform</th>
                  <th>Provider</th>
                  <th>Min / Max</th>
                  <th>Harga Modal ($)</th>
                  <th>Harga Jual ($)</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                  {paginated.map((s) => {
                    const isSelected = selectedIds.has(s.id);
                    return (
                      <tr
                        key={s.id}
                        className={`transition-colors ${isSelected ? "bg-zinc-50" : "hover:bg-zinc-50/70"
                          }`}
                      >
                        <td className="text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(s.id)}
                            className="adm-check"
                          />
                        </td>
                        <td className="font-bold font-mono text-zinc-900">
                          #{s.id}
                        </td>
                        <td className="font-bold text-zinc-900 max-w-xs">
                          <div className="truncate font-semibold text-zinc-900" title={s.service_name}>
                            {s.service_name}
                          </div>
                          {s.desc ? (
                            <button
                              type="button"
                              onClick={() => setPreviewModal({ isOpen: true, serviceName: s.service_name, desc: s.desc })}
                              className="adm-tag mt-1 cursor-pointer hover:bg-zinc-200 transition-colors"
                              title="Lihat deskripsi layanan"
                            >
                              <FileText className="w-2.5 h-2.5" />
                              <span>Lihat Deskripsi</span>
                            </button>
                          ) : (
                            <span className="adm-tag adm-tag--warn mt-1">
                              Belum ada deskripsi
                            </span>
                          )}
                        </td>
                        <td className="">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-700 border border-[#e4e4e7]">
                            {s.category?.name || `Kategori #${s.id_category}`}
                          </span>
                        </td>
                        <td className="">
                          {s.api_provider ? (
                            <div>
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                                title={s.api_provider.uuid ? `Provider UUID: ${s.api_provider.uuid}` : undefined}
                              >
                                {s.api_provider.name}
                              </span>
                              <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                                ID: {s.service_id}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-100 text-zinc-600 border border-[#e4e4e7]">
                                Manual
                              </span>
                              {s.service_id && (
                                <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                                  ID: {s.service_id}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="font-mono text-zinc-600">
                          {s.min} / {s.max}
                        </td>
                        <td className="font-mono text-zinc-500">
                          ${Number(s.rate_api || 0).toFixed(4)}
                        </td>
                        <td className="font-extrabold text-zinc-900 font-mono">
                          ${Number(s.rate_sale || 0).toFixed(4)}
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleGenerateSingle(s)}
                              disabled={generatingId === s.id}
                              className="adm-iconbtn"
                              title="Generate Deskripsi dengan AI (Berdasarkan Judul)"
                              aria-label={`Generate deskripsi ${s.service_name}`}
                            >
                              {generatingId === s.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles />
                              )}
                            </button>
                            <Link
                              href={`/admin/service/${s.id}/edit`}
                              className="adm-iconbtn"
                              title="Edit"
                              aria-label={`Edit layanan ${s.service_name}`}
                            >
                              <Edit />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(s.id, s.service_name)}
                              className="adm-iconbtn adm-iconbtn--danger"
                              title="Hapus"
                              aria-label={`Hapus layanan ${s.service_name}`}
                            >
                              <Trash2 />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                }
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setCurrentPage(1);
          }}
        />
      </section>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false })}
        onConfirm={handleConfirmDelete}
        title="Hapus Layanan SMM?"
        message={
          <>
            Apakah Anda yakin ingin menghapus layanan{" "}
            <span className="font-bold text-zinc-800">"{deleteModal.name}"</span>?
            Layanan ini tidak akan tersedia lagi untuk pemesanan member.
          </>
        }
        confirmText="Ya, Hapus Layanan"
        cancelText="Batal"
        type="danger"
        isLoading={deleteModal.isDeleting}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={bulkDeleteModal.isOpen}
        onClose={() => setBulkDeleteModal({ isOpen: false, isDeleting: false })}
        onConfirm={handleConfirmBulkDelete}
        title={`Hapus ${selectedIds.size} Layanan Terpilih?`}
        message={
          <>
            Apakah Anda yakin ingin menghapus{" "}
            <span className="font-bold text-zinc-800">{selectedIds.size} layanan</span> terpilih?
            Layanan-layanan ini akan dihapus secara permanen dan tidak dapat dipulihkan.
          </>
        }
        confirmText={`Ya, Hapus (${selectedIds.size}) Layanan`}
        cancelText="Batal"
        type="danger"
        isLoading={bulkDeleteModal.isDeleting}
      />
      {/* Description Preview Modal */}
      {previewModal.isOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <div>
                <h3 className="adm-modal-title">Deskripsi Layanan</h3>
                <p className="adm-modal-sub line-clamp-1 font-medium">{previewModal.serviceName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModal({ isOpen: false, serviceName: "", desc: "" })}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <div className="adm-modal-body flex-1 overflow-y-auto">
              <div className="adm-codeblock text-xs font-sans whitespace-pre-wrap">
                {previewModal.desc || "Tidak ada deskripsi."}
              </div>
            </div>

            <div className="adm-modal-foot">
              <span className="text-[11px] text-zinc-400">
                Format: Clean English Text
              </span>
              <button
                type="button"
                onClick={() => setPreviewModal({ isOpen: false, serviceName: "", desc: "" })}
                className="adm-btn adm-btn--ghost"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Generate AI Semua Layanan */}
      {generateAllModal.isOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="adm-modal-head adm-modal-head--center sticky top-0 z-10 bg-white">
              <div className="flex items-center gap-2.5">
                <span className="adm-modal-head__icon">
                  <Sparkles />
                </span>
                <div>
                  <h3 className="adm-modal-title">
                    Generate Deskripsi Otomatis (Gemini AI)
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-zinc-500 font-medium">
                      Otomatisasi deskripsi untuk katalog layanan Anda
                    </span>
                    <span className="adm-tag adm-tag--paid">
                      Strict Data Fidelity
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setGenerateAllModal((prev) => ({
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
            {!generateAllModal.hasApiKey && (
              <div className="adm-notice adm-notice--warning items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">API Key Gemini Diperlukan:</span>
                    <p className="mt-0.5 text-amber-700">
                      Silakan masukkan Google Gemini API Key di Pengaturan Sistem terlebih dahulu sebelum menjalankan generate.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/setting"
                  target="_blank"
                  className="adm-btn adm-btn--sm adm-btn--primary shrink-0"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Buka Pengaturan</span>
                </Link>
              </div>
            )}

            {/* Error Message if any */}
            {generateAllModal.error && (
              <div className="adm-notice adm-notice--danger">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{generateAllModal.error}</span>
              </div>
            )}

            {/* Statistics Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="adm-subcard p-3.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  Total Layanan
                </span>
                <div className="text-lg font-black text-zinc-900 mt-0.5">
                  {generateAllModal.isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                  ) : (
                    `${generateAllModal.totalServices}`
                  )}
                </div>
              </div>

              <div className="adm-notice adm-notice--warning flex-col items-start gap-1">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                  Belum Ada Deskripsi
                </span>
                <div className="text-lg font-black text-amber-700 mt-0.5">
                  {generateAllModal.isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                  ) : (
                    `${generateAllModal.emptyDescServices}`
                  )}
                </div>
              </div>

              <div className="adm-notice adm-notice--success flex-col items-start gap-1">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                  Sudah Terisi
                </span>
                <div className="text-lg font-black text-emerald-700 mt-0.5">
                  {generateAllModal.isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-900" />
                  ) : (
                    `${generateAllModal.filledDescServices}`
                  )}
                </div>
              </div>
            </div>

            {/* Filter & Options */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="adm-label">
                  Pilih Kategori Layanan:
                </label>
                <select
                  value={generateAllModal.selectedCategory}
                  onChange={(e) =>
                    setGenerateAllModal((prev) => ({
                      ...prev,
                      selectedCategory: e.target.value,
                    }))
                  }
                  className="adm-select"
                >
                  <option value="all">
                    Semua Kategori ({generateAllModal.emptyDescServices} layanan kosong)
                  </option>
                  {generateAllModal.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.empty} kosong dari {c.total})
                    </option>
                  ))}
                </select>
              </div>

              <label className="adm-subcard flex-row items-center p-3 gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateAllModal.onlyEmpty}
                  onChange={(e) =>
                    setGenerateAllModal((prev) => ({
                      ...prev,
                      onlyEmpty: e.target.checked,
                    }))
                  }
                  className="adm-check"
                />
                <div className="text-xs">
                  <span className="font-bold text-zinc-800">
                    Hanya isi layanan yang belum memiliki deskripsi
                  </span>
                  <p className="text-[11px] text-zinc-500">
                    Rekomendasi: Layanan yang sudah memiliki deskripsi tidak akan ditimpa ulang.
                  </p>
                </div>
              </label>

              <div className="adm-subcard flex-row items-center justify-between p-3 gap-3">
                <div>
                  <span className="text-xs font-bold text-zinc-800">
                    Batas Proses per Batch:
                  </span>
                  <p className="text-[11px] text-zinc-500">
                    Jumlah layanan yang diproses per batch eksekusi
                  </p>
                </div>
                <select
                  value={generateAllModal.limit}
                  onChange={(e) =>
                    setGenerateAllModal((prev) => ({
                      ...prev,
                      limit: Number(e.target.value),
                    }))
                  }
                  className="adm-select adm-select-sm"
                >
                  <option value={10}>10 Layanan per Batch</option>
                  <option value={20}>20 Layanan per Batch</option>
                  <option value={50}>50 Layanan per Batch</option>
                  <option value={100}>100 Layanan per Batch</option>
                  <option value={250}>Semua Layanan Sekaligus (Sampai Selesai)</option>
                </select>
              </div>
            </div>

            {/* Single Service Preview */}
            {generateAllModal.previewDesc && (
              <div className="adm-notice adm-notice--warning flex-col items-stretch gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>Pratinjau Sampel AI: {generateAllModal.previewServiceName}</span>
                  </span>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                    Draft Preview
                  </span>
                </div>
                <div className="adm-codeblock bg-white max-h-48 overflow-y-auto">
                  {generateAllModal.previewDesc}
                </div>
                <p className="text-[11px] text-amber-800 leading-tight">
                  ℹ️ Ini hanya contoh pratinjau dan <strong>belum disimpan ke database</strong>. Klik tombol hijau <strong>"Mulai Generate Semua"</strong> di bawah untuk menerapkan dan menyimpannya permanen.
                </p>
              </div>
            )}

            {/* Finished Results List */}
            {generateAllModal.results && generateAllModal.results.length > 0 && (
              <div className="adm-notice adm-notice--success flex-col items-stretch gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900" />
                    <span>
                      Tersimpan ke Database ({generateAllModal.results.length} Layanan):
                    </span>
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                    Tersimpan Permanen
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  ✅ Seluruh deskripsi di bawah telah berhasil diperbarui di database PostgreSQL dan tabel katalog telah disinkronkan.
                </p>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {generateAllModal.results.map((res) => (
                    <div
                      key={res.id}
                      className="adm-subcard p-2.5 gap-1 bg-white border-emerald-200"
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
                disabled={generateAllModal.isGenerating || generateAllModal.isLoadingStats}
                onClick={() => handleRunGenerateAll(true)}
                className="adm-btn adm-btn--sm"
              >
                {generateAllModal.isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-900" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>Pratinjau Sample</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setGenerateAllModal((prev) => ({
                      ...prev,
                      isOpen: false,
                      previewDesc: null,
                      results: null,
                    }))
                  }
                  className="adm-btn adm-btn--ghost"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={
                    generateAllModal.isGenerating ||
                    !generateAllModal.hasApiKey ||
                    (generateAllModal.emptyDescServices === 0 && generateAllModal.onlyEmpty)
                  }
                  onClick={() => handleRunGenerateAll(false)}
                  className="adm-btn adm-btn--primary"
                >
                  {generateAllModal.isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sedang Generate AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Mulai Generate Semua</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
