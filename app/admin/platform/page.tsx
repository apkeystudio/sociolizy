"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Layers,
  Plus,
  Search,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import TablePagination from "@/app/admin/components/table-pagination";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch } from "@/lib/client-cache";

export default function AdminPlatformPage() {
  const { toast } = useToast();
  const {
    data: platformsData,
    isLoading,
    isRefreshing,
    refresh: fetchPlatforms,
    mutate,
  } = useCachedFetch<any[]>("/api/admin/platform", { ttlMs: 5_000 });

  const platforms = useMemo(() => platformsData || [], [platformsData]);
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
      const res = await fetch(`/api/admin/platform/${deleteModal.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `Platform "${deleteModal.name}" berhasil dihapus.`);
        mutate((prev) => (prev ? prev.filter((p: any) => p.id !== deleteModal.id) : []));
        setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus platform.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus data platform.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const filtered = platforms.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-4">
      {/* Table */}
      <section className="adm-tablecard" aria-label="Daftar Platform">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Platform Media Sosial</h2>
            <span className="adm-tablecard__count">{platforms.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchPlatforms()}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <Link href="/admin/platform/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>Tambah Platform</span>
            </Link>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter platform">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{platforms.length}</span>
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
                placeholder="Cari platform..."
                aria-label="Cari platform"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data platform...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Layers />
              </span>
              <b>{search ? "Tidak ada platform yang cocok" : "Belum ada platform"}</b>
              <p>
                {search
                  ? "Ubah kata kunci pencarian atau reset filter."
                  : "Klik tombol Tambah Platform di atas untuk menambahkan platform pertama."}
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>UUID</th>
                  <th>Nama Platform</th>
                  <th>Slug</th>
                  <th>Jumlah Kategori</th>
                  <th>Dibuat Pada</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono font-semibold text-zinc-900">#{p.id}</td>
                      <td className="max-w-[140px] truncate font-mono text-[11px] text-zinc-400">{p.uuid}</td>
                      <td className="font-semibold text-zinc-900">{p.name}</td>
                      <td className="font-mono text-zinc-500">{p.slug}</td>
                      <td>
                        <span className="inline-flex items-center rounded-full border border-[#e4e4e7] bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                          {p._count?.categories || 0} Kategori
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-zinc-500">
                        {new Date(p.create_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/platform/${p.id}/edit`}
                            className="adm-iconbtn"
                            title="Edit"
                            aria-label={`Edit platform ${p.name}`}
                          >
                            <Edit />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(p.id, p.name)}
                            className="adm-iconbtn adm-iconbtn--danger"
                            title="Hapus"
                            aria-label={`Hapus platform ${p.name}`}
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
        title="Hapus Platform?"
        message={
          <>
            Apakah Anda yakin ingin menghapus platform{" "}
            <span className="font-bold text-zinc-800">"{deleteModal.name}"</span>?
            Semua kategori dan layanan terkait yang berada di dalam platform ini juga akan dihapus.
          </>
        }
        confirmText="Ya, Hapus Platform"
        cancelText="Batal"
        type="danger"
        isLoading={deleteModal.isDeleting}
      />
    </div>
  );
}
