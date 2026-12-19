"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Server,
  Plus,
  RefreshCw,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Coins,
} from "lucide-react";

import { Search } from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch } from "@/lib/client-cache";

export default function AdminProviderPage() {
  const { toast } = useToast();
  const {
    data: providersData,
    isLoading,
    isRefreshing,
    refresh: fetchProviders,
    mutate,
  } = useCachedFetch<any[]>("/api/admin/provider", { ttlMs: 5_000 });

  const providers = useMemo(() => providersData || [], [providersData]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Direct balance update loading states
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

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

  // Direct update balance from API without modal/form
  const handleDirectSync = async (provider: any) => {
    if (syncingId !== null) return;
    setSyncingId(provider.id);

    try {
      const res = await fetch(`/api/admin/provider/${provider.id}/sync-balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auto_save: true }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(
          "Gagal Update Saldo",
          json.message || `Tidak dapat mengambil saldo dari provider "${provider.name}".`
        );
        return;
      }

      const updatedBalance =
        json.data?.numeric_balance ?? parseFloat(String(json.data?.balance || "0"));

      mutate((prev) =>
        prev
          ? prev.map((p: any) =>
              p.id === provider.id ? { ...p, balance: updatedBalance } : p
            )
          : []
      );

      toast.success(
        "Saldo Berhasil Diupdate",
        `Saldo "${provider.name}" langsung diupdate menjadi $${Number(updatedBalance).toFixed(2)}`
      );
    } catch (err: any) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Gagal menghubungi server API provider.");
    } finally {
      setSyncingId(null);
    }
  };

  // Direct update all providers balance
  const handleSyncAll = async () => {
    if (providers.length === 0 || isSyncingAll) return;
    setIsSyncingAll(true);
    let successCount = 0;
    let failCount = 0;

    for (const prov of providers) {
      try {
        const res = await fetch(`/api/admin/provider/${prov.id}/sync-balance`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ auto_save: true }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          const updatedBalance =
            json.data?.numeric_balance ?? parseFloat(String(json.data?.balance || "0"));
          mutate((prev) =>
            prev
              ? prev.map((p: any) =>
                  p.id === prov.id ? { ...p, balance: updatedBalance } : p
                )
              : []
          );
          successCount++;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    setIsSyncingAll(false);
    if (successCount > 0) {
      toast.success(
        "Sinkronisasi Selesai",
        `${successCount} provider berhasil diperbarui saldo riilnya.`
      );
    }
    if (failCount > 0) {
      toast.error("Sebagian Gagal", `${failCount} provider gagal diupdate.`);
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
      const res = await fetch(`/api/admin/provider/${deleteModal.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `Provider "${deleteModal.name}" berhasil dihapus.`);
        mutate((prev) => (prev ? prev.filter((p: any) => p.id !== deleteModal.id) : []));
        setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus data provider.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus data provider.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const filtered = providers.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()) ||
      (p.uuid && p.uuid.toLowerCase().includes(search.toLowerCase()))
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-4">
      {/* Providers Table */}
      <section className="adm-tablecard" aria-label="Daftar Provider">
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Penyedia API (Provider SMM)</h2>
            <span className="adm-tablecard__count">{providers.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchProviders()}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <Link href="/admin/provider/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <Plus className="w-4 h-4" />
              <span>Tambah Provider</span>
            </Link>
          </div>
        </div>

        {/* Tier 2: Quick Actions */}
        <div className="adm-quickbar">
          <div className="adm-quickbar__inner">
            <span className="adm-quickbar__label">Aksi Cepat</span>
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={isSyncingAll || isLoading || providers.length === 0}
              className="adm-btn adm-btn--xsm"
              title="Update saldo semua provider langsung dari API ($)"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? "animate-spin" : ""}`} />
              <span>{isSyncingAll ? "Mengupdate..." : "Sync Semua Saldo"}</span>
            </button>
          </div>
        </div>

        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter provider">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{providers.length}</span>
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
                placeholder="Cari provider..."
                aria-label="Cari provider"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data provider dari database...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Server />
              </span>
              <b>{search ? "Tidak ada provider yang cocok" : "Belum ada provider di database"}</b>
              <p>
                {search
                  ? "Ubah kata kunci pencarian atau reset filter."
                  : "Tambahkan server provider API SMM pertama Anda dengan tombol Tambah Provider."}
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Provider</th>
                  <th>Slug</th>
                  <th>URL Endpoint</th>
                  <th>API Key</th>
                  <th>Saldo ($)</th>
                  <th>Status</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono font-semibold text-zinc-900">#{p.id}</td>
                    <td>
                      <div className="font-semibold text-zinc-900">{p.name}</div>
                      {p.uuid && (
                        <div className="font-mono text-[10px] text-zinc-400 select-all" title="UUID Provider">
                          {p.uuid}
                        </div>
                      )}
                    </td>
                    <td className="font-mono text-zinc-500">{p.slug}</td>
                    <td className="max-w-[180px] truncate font-mono text-[11px] text-zinc-500" title={p.url}>
                      {p.url || "-"}
                    </td>
                    <td className="font-mono text-zinc-400">••••••••••••••••</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-zinc-900">
                          ${Number(p.balance || 0).toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDirectSync(p)}
                          disabled={syncingId === p.id}
                          className="adm-btn adm-btn--xsm"
                          title="Langsung update saldo riil dari API provider ($)"
                        >
                          {syncingId === p.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          <span>{syncingId === p.id ? "Updating..." : "Update"}</span>
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Aktif
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleDirectSync(p)}
                          disabled={syncingId === p.id}
                          className="adm-iconbtn"
                          title="Langsung update saldo riil dari API provider ($)"
                          aria-label={`Update saldo ${p.name}`}
                        >
                          {syncingId === p.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Coins />
                          )}
                        </button>
                        <Link
                          href={`/admin/provider/${p.id}/edit`}
                          className="adm-iconbtn"
                          title="Edit"
                          aria-label={`Edit provider ${p.name}`}
                        >
                          <Edit />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(p.id, p.name)}
                          className="adm-iconbtn adm-iconbtn--danger"
                          title="Hapus"
                          aria-label={`Hapus provider ${p.name}`}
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
        title="Hapus API Provider?"
        message={
          <>
            Apakah Anda yakin ingin menghapus provider{" "}
            <span className="font-bold text-zinc-800">"{deleteModal.name}"</span>?
            Semua konfigurasi sinkronisasi API untuk provider ini tidak akan dapat digunakan lagi.
          </>
        }
        confirmText="Ya, Hapus Provider"
        cancelText="Batal"
        type="danger"
        isLoading={deleteModal.isDeleting}
      />
    </div>
  );
}
