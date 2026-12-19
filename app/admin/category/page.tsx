"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FolderTree,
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

export default function AdminCategoryPage() {
  const { toast } = useToast();
  const {
    data: categoriesData,
    isLoading,
    isRefreshing,
    refresh: fetchCategories,
    mutate,
  } = useCachedFetch<any[]>("/api/admin/category", { ttlMs: 5_000 });

  const categories = useMemo(() => categoriesData || [], [categoriesData]);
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
      const res = await fetch(`/api/admin/category/${deleteModal.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `Kategori "${deleteModal.name}" berhasil dihapus.`);
        mutate((prev) => (prev ? prev.filter((c: any) => c.id !== deleteModal.id) : []));
        setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus kategori.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus data kategori.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.platform?.name && c.platform.name.toLowerCase().includes(search.toLowerCase())) ||
      c.slug.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-4">
      {/* Table */}
      <section className="adm-tablecard" aria-label="Daftar Kategori">
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Kategori Sosial Media</h2>
            <span className="adm-tablecard__count">{categories.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchCategories()}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <Link href="/admin/category/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>Tambah Kategori</span>
            </Link>
          </div>
        </div>

        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter kategori">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{categories.length}</span>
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
                placeholder="Cari kategori..."
                aria-label="Cari kategori"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data kategori...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <FolderTree />
              </span>
              <b>{search ? "Tidak ada kategori yang cocok" : "Belum ada kategori"}</b>
              <p>
                {search
                  ? "Ubah kata kunci pencarian atau reset filter."
                  : "Pastikan Anda telah membuat Platform terlebih dahulu sebelum membuat Kategori."}
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Kategori</th>
                  <th>Platform Induk</th>
                  <th>Slug</th>
                  <th>Jumlah Layanan</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono font-semibold text-zinc-900">#{c.id}</td>
                    <td className="font-semibold text-zinc-900">{c.name}</td>
                    <td>
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {c.platform?.name || `Platform #${c.id_platform}`}
                      </span>
                    </td>
                    <td className="font-mono text-zinc-500">{c.slug}</td>
                    <td className="font-medium text-zinc-800">{c._count?.services || 0} Layanan</td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/category/${c.id}/edit`}
                          className="adm-iconbtn"
                          title="Edit"
                          aria-label={`Edit kategori ${c.name}`}
                        >
                          <Edit />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(c.id, c.name)}
                          className="adm-iconbtn adm-iconbtn--danger"
                          title="Hapus"
                          aria-label={`Hapus kategori ${c.name}`}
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
        title="Hapus Kategori?"
        message={
          <>
            Apakah Anda yakin ingin menghapus kategori{" "}
            <span className="font-bold text-zinc-800">"{deleteModal.name}"</span>?
            Semua layanan SMM yang berada di bawah kategori ini juga akan terhapus.
          </>
        }
        confirmText="Ya, Hapus Kategori"
        cancelText="Batal"
        type="danger"
        isLoading={deleteModal.isDeleting}
      />
    </div>
  );
}
