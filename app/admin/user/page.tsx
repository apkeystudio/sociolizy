"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Search,
  Shield,
  Wallet,
  Key,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Globe,
  Eye,
  Copy,
  Check,
  X,
  Calendar,
  Clock,
  UserCheck,
} from "lucide-react";

import TablePagination from "@/app/admin/components/table-pagination";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch } from "@/lib/client-cache";

interface UserItem {
  id: number;
  uuid: string;
  username: string;
  email: string;
  level: "Admin" | "Member";
  balance: number | string;
  api_key: string | null;
  server_area: string;
  create_at: string;
  update_at: string;
}

interface RegionItem {
  code: string;
  name: string;
  flag: string;
}

export default function AdminUserPage() {
  const { toast } = useToast();
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const {
    data: usersData,
    isLoading,
    isRefreshing,
    refresh: fetchUsers,
    mutate,
  } = useCachedFetch<UserItem[]>("/api/admin/user", {
    ttlMs: 5_000,
    onSuccess: (data: any) => {
      if (data && data.regions) {
        setRegions(data.regions);
      }
    },
  });

  const users: UserItem[] = useMemo(() => {
    if (!usersData) return [];
    if (Array.isArray(usersData)) return usersData;
    if ((usersData as any).data && Array.isArray((usersData as any).data)) return (usersData as any).data;
    return [];
  }, [usersData]);

  const [filterLevel, setFilterLevel] = useState("Semua");
  const [filterRegion, setFilterRegion] = useState("Semua");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Quick Copy Feedback State
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Detail Modal State
  const [detailUser, setDetailUser] = useState<UserItem | null>(null);

  // Delete Confirmation Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: number | null;
    username: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    id: null,
    username: "",
    isDeleting: false,
  });

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
    toast.success("Berhasil Disalin", `${label} berhasil disalin ke papan klip.`);
  };

  const openDeleteModal = (id: number, username: string) => {
    setDeleteModal({
      isOpen: true,
      id,
      username,
      isDeleting: false,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/user/${deleteModal.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil Dihapus", json.message || `Pengguna "${deleteModal.username}" berhasil dihapus.`);
        mutate((prev: any) => (prev ? prev.filter((u: any) => u.id !== deleteModal.id) : []));
        setDeleteModal({ isOpen: false, id: null, username: "", isDeleting: false });
      } else {
        toast.error("Gagal Menghapus", json.message || "Gagal menghapus pengguna.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan saat menghapus pengguna.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  // Filter Logic
  const filteredUsers = users.filter((u) => {
    const s = search.toLowerCase();
    const matchSearch =
      u.username.toLowerCase().includes(s) ||
      u.email.toLowerCase().includes(s) ||
      (u.uuid && u.uuid.toLowerCase().includes(s)) ||
      (u.server_area && u.server_area.toLowerCase().includes(s));

    const matchLevel = filterLevel === "Semua" || u.level === filterLevel;
    const matchRegion = filterRegion === "Semua" || u.server_area === filterRegion;

    return matchSearch && matchLevel && matchRegion;
  });

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage) || 1;
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Aggregate Stats
  const totalBalance = users.reduce((acc, u) => acc + Number(u.balance || 0), 0);
  const totalAdmins = users.filter((u) => u.level === "Admin").length;
  const totalMembers = users.filter((u) => u.level === "Member").length;

  const getRegionMeta = (code: string) => {
    const found = regions.find((r) => r.code.toUpperCase() === (code || "SG").toUpperCase());
    return found || { code: code || "SG", name: code || "SG", flag: "🌐" };
  };

  return (
    <div className="space-y-5">
      {/* Overview Stat Cards */}
      <div className="adm-figures">
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Pengguna</p>
            <span className="adm-figure__icon"><Users /></span>
          </div>
          <div className="adm-figure__value">{users.length}</div>
          <div className="adm-figure__meta">Seluruh akun terdaftar</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Member</p>
            <span className="adm-figure__icon"><UserCheck /></span>
          </div>
          <div className="adm-figure__value">{totalMembers}</div>
          <div className="adm-figure__meta">Akun dengan akses member</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Administrator</p>
            <span className="adm-figure__icon"><Shield /></span>
          </div>
          <div className="adm-figure__value">{totalAdmins}</div>
          <div className="adm-figure__meta">Akun pengelola panel</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Saldo</p>
            <span className="adm-figure__icon"><Wallet /></span>
          </div>
          <div className="adm-figure__value">${totalBalance.toFixed(2)}</div>
          <div className="adm-figure__meta">Akumulasi saldo pengguna</div>
        </div>
      </div>

      {/* Users Data Table */}
      <section className="adm-tablecard" aria-label="Manajemen Pengguna">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Manajemen Pengguna</h2>
            <span className="adm-tablecard__count">{filteredUsers.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchUsers()}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <Link href="/admin/user/create" className="adm-btn adm-btn--sm adm-btn--primary">
              <UserPlus className="w-4 h-4" />
              <span>Tambah Pengguna</span>
            </Link>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter level pengguna">
            {[
              { key: "Semua", count: users.length },
              { key: "Member", count: totalMembers },
              { key: "Admin", count: totalAdmins },
            ].map(({ key, count }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filterLevel === key}
                onClick={() => {
                  setFilterLevel(key);
                  setCurrentPage(1);
                }}
                className={`adm-tab ${filterLevel === key ? "is-active" : ""}`}
              >
                <span>{key}</span>
                <span className="adm-tab__count">{count}</span>
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            {regions.length > 0 && (
              <select
                value={filterRegion}
                onChange={(e) => {
                  setFilterRegion(e.target.value);
                  setCurrentPage(1);
                }}
                className="adm-select-sm"
                aria-label="Filter wilayah server"
              >
                <option value="Semua">Semua Wilayah</option>
                {regions.map((reg) => (
                  <option key={reg.code} value={reg.code}>
                    {reg.flag} {reg.name} ({reg.code})
                  </option>
                ))}
              </select>
            )}

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari user, email, UUID..."
                aria-label="Cari pengguna"
              />
            </div>

            {(search || filterLevel !== "Semua" || filterRegion !== "Semua") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilterLevel("Semua");
                  setFilterRegion("Semua");
                  setCurrentPage(1);
                }}
                className="adm-btn adm-btn--sm adm-btn--ghost"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table Content */}
        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat daftar pengguna dari database...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Users />
              </span>
              <b>Tidak ada pengguna yang cocok</b>
              <p>Ubah kata kunci pencarian atau reset filter level dan wilayah.</p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Pengguna &amp; UUID</th>
                  <th>Email</th>
                  <th>Level</th>
                  <th>Wilayah (Server)</th>
                  <th>Saldo</th>
                  <th>API Key</th>
                  <th>Terdaftar</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                  {paginatedUsers.map((u) => {
                    const reg = getRegionMeta(u.server_area);
                    return (
                      <tr key={u.id} className="hover:bg-zinc-100 transition-colors">
                        {/* ID */}
                        <td className="font-bold font-mono text-zinc-900">
                          #{u.id}
                        </td>

                        {/* User & UUID */}
                        <td className="">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-900 font-bold flex items-center justify-center text-xs flex-shrink-0">
                              {u.username.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-zinc-900 block truncate">
                                {u.username}
                              </span>
                              {u.uuid && (
                                <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                                  <span>{u.uuid.substring(0, 8)}...</span>
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(u.uuid, `UUID #${u.id}`)}
                                    className="hover:text-zinc-600 cursor-pointer"
                                    title="Salin UUID lengkap"
                                  >
                                    {copiedKey === `UUID #${u.id}` ? (
                                      <Check className="w-2.5 h-2.5 text-zinc-900" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="text-zinc-600">{u.email}</td>

                        {/* Level */}
                        <td className="">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              u.level === "Admin"
                                ? "bg-zinc-100 text-zinc-700 border border-[#e4e4e7]"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                          >
                            {u.level}
                          </span>
                        </td>

                        {/* Server Area / Region */}
                        <td className="">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-zinc-100 border border-[#e4e4e7] text-zinc-700 font-mono"
                            title={reg.name}
                          >
                            <Globe className="w-3 h-3 text-emerald-500" />
                            <span>{reg.flag} {u.server_area || "SG"}</span>
                          </span>
                        </td>

                        {/* Saldo */}
                        <td className="font-bold font-mono text-zinc-900">
                          ${Number(u.balance || 0).toFixed(2)}
                        </td>

                        {/* API Key */}
                        <td className="font-mono text-[11px] text-zinc-400">
                          {u.api_key ? (
                            <div className="flex items-center gap-1.5">
                              <span className="truncate max-w-[90px]">{u.api_key.substring(0, 10)}...</span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(u.api_key!, `API Key #${u.id}`)}
                                className="text-zinc-400 hover:text-zinc-600 cursor-pointer"
                                title="Salin API Key"
                              >
                                {copiedKey === `API Key #${u.id}` ? (
                                  <Check className="w-3 h-3 text-zinc-900" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-zinc-300">-</span>
                          )}
                        </td>

                        {/* Terdaftar */}
                        <td className="text-zinc-500">
                          <div>
                            {new Date(u.create_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          {u.update_at && (
                            <div className="text-[10px] text-zinc-400">
                              Up: {new Date(u.update_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                            </div>
                          )}
                        </td>

                        {/* Aksi */}
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Detail Modal Button */}
                            <button
                              type="button"
                              onClick={() => setDetailUser(u)}
                              className="adm-iconbtn"
                              title="Lihat Detail Lengkap"
                              aria-label={`Lihat detail ${u.username}`}
                            >
                              <Eye />
                            </button>

                            {/* Edit Button */}
                            <Link
                              href={`/admin/user/${u.id}/edit`}
                              className="adm-iconbtn"
                              title="Edit Pengguna"
                              aria-label={`Edit pengguna ${u.username}`}
                            >
                              <Edit />
                            </Link>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => openDeleteModal(u.id, u.username)}
                              className="adm-iconbtn adm-iconbtn--danger"
                              title="Hapus Pengguna"
                              aria-label={`Hapus pengguna ${u.username}`}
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
          totalItems={filteredUsers.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setCurrentPage(1);
          }}
        />
      </section>

      {/* User Detail Quick View Modal */}
      {detailUser && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-lg w-full p-6 sm:p-7 overflow-hidden">
            <button
              onClick={() => setDetailUser(null)}
              className="adm-iconbtn absolute top-5 right-5"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-zinc-100 text-zinc-900 font-extrabold flex items-center justify-center text-base shadow-xs">
                {detailUser.username.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-zinc-900">
                    {detailUser.username}
                  </h3>
                  <span className={`adm-tag ${detailUser.level === "Admin" ? "" : "adm-tag--paid"}`}>
                    {detailUser.level}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">ID Akun: #{detailUser.id}</p>
              </div>
            </div>

            {/* Info Grid */}
            <div className="space-y-3 text-xs divide-y divide-[#f0f0f2]">
              {/* UUID */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="font-semibold text-zinc-500">UUID Pengguna:</span>
                <div className="flex items-center gap-1.5 font-mono text-zinc-800 bg-[#fafafa] px-2 py-1 rounded-lg border border-[#e4e4e7] text-[11px] break-all">
                  <span>{detailUser.uuid}</span>
                  <button
                    onClick={() => copyToClipboard(detailUser.uuid, "UUID")}
                    className="adm-iconbtn adm-iconbtn--xs"
                    title="Salin UUID"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Email */}
              <div className="pt-2 flex items-center justify-between">
                <span className="font-semibold text-zinc-500">Email:</span>
                <span className="font-medium text-zinc-800">{detailUser.email}</span>
              </div>

              {/* Wilayah Server */}
              <div className="pt-2 flex items-center justify-between">
                <span className="font-semibold text-zinc-500">Wilayah Server (server_area):</span>
                <span className="adm-tag adm-tag--paid !rounded-lg font-mono text-xs">
                  <Globe />
                  <span>
                    {getRegionMeta(detailUser.server_area).flag} {detailUser.server_area} ({getRegionMeta(detailUser.server_area).name})
                  </span>
                </span>
              </div>

              {/* Saldo */}
              <div className="pt-2 flex items-center justify-between">
                <span className="font-semibold text-zinc-500">Saldo Deposit:</span>
                <span className="font-bold font-mono text-emerald-600 text-sm">
                  Rp {Number(detailUser.balance || 0).toLocaleString("id-ID")}
                </span>
              </div>

              {/* API Key */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="font-semibold text-zinc-500">API Key:</span>
                <div className="flex items-center gap-1.5 font-mono text-zinc-800 bg-[#fafafa] px-2 py-1 rounded-lg border border-[#e4e4e7] text-[11px] break-all">
                  <span>{detailUser.api_key || "-"}</span>
                  {detailUser.api_key && (
                    <button
                      onClick={() => copyToClipboard(detailUser.api_key!, "API Key")}
                      className="adm-iconbtn adm-iconbtn--xs"
                      title="Salin API Key"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Timestamps */}
              <div className="pt-2 grid grid-cols-2 gap-2 text-zinc-600">
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Terdaftar Pada</span>
                  <span>{new Date(detailUser.create_at).toLocaleString("id-ID")}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Terakhir Diperbarui</span>
                  <span>{new Date(detailUser.update_at || detailUser.create_at).toLocaleString("id-ID")}</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="adm-modal-foot adm-modal-foot--end">
              <Link
                href={`/admin/user/${detailUser.id}/edit`}
                className="adm-btn adm-btn--primary"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Pengguna</span>
              </Link>
              <button
                onClick={() => setDetailUser(null)}
                className="adm-btn adm-btn--ghost"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null, username: "", isDeleting: false })}
        onConfirm={handleConfirmDelete}
        title="Hapus Pengguna?"
        message={
          <>
            Apakah Anda yakin ingin menghapus akun{" "}
            <span className="font-bold text-zinc-800">"{deleteModal.username}"</span>?
            Data saldo, transaksi, dan riwayat pesanan pengguna ini akan terhapus secara permanen.
          </>
        }
        confirmText="Ya, Hapus Pengguna"
        cancelText="Batal"
        type="danger"
        isLoading={deleteModal.isDeleting}
      />
    </div>
  );
}
