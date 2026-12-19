"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Coins,
  Search,
  RefreshCw,
  ExternalLink,
  SlidersHorizontal,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Calendar,
  Eye,
  Edit,
  Trash2,
  X,
  Save,
  Copy,
  Check,
  User,
  Hash,
  FileText,
} from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";
import { isCryptomusEditDisabled } from "@/lib/cryptomus-status";

interface CryptomusTx {
  id: number;
  uuid: string;
  order_id: string;
  user_id?: number | null;
  amount: string | number;
  currency: string;
  crypto_amount?: string | number | null;
  crypto_currency?: string | null;
  payment_status: string;
  invoice_url?: string | null;
  txid?: string | null;
  raw_response?: string | null;
  create_at: string;
  update_at?: string;
  user?: {
    id: number;
    username: string;
    email: string;
    name?: string | null;
    balance?: number;
  } | null;
}

export default function AdminCryptomusHistoryPage() {
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<CryptomusTx[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [total, setTotal] = useState(0);

  // Modal States
  const [detailModalTx, setDetailModalTx] = useState<CryptomusTx | null>(null);
  const [editModalTx, setEditModalTx] = useState<CryptomusTx | null>(null);
  const [deleteModalTx, setDeleteModalTx] = useState<CryptomusTx | null>(null);

  // Edit Form States
  const [editStatus, setEditStatus] = useState("pending");
  const [editAmount, setEditAmount] = useState("");
  const [editTxid, setEditTxid] = useState("");
  const [editCreditBalance, setEditCreditBalance] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(itemsPerPage),
        status: statusFilter,
        search,
      });

      const res = await fetch(`/api/admin/cryptomus/history?${params.toString()}`);
      const json = await res.json();

      if (json.success) {
        setTransactions(json.data || []);
        setTotal(json.pagination?.total || 0);
      } else {
        toast.error("Gagal Memuat", json.message);
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Tidak dapat mengambil riwayat transaksi");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();

    const handleDepositUpdate = (e: any) => {
      const data = e.detail;
      if (!data?.order_id) return;
      setTransactions((prev) =>
        prev.map((t) =>
          t.order_id === data.order_id ? { ...t, payment_status: data.status } : t
        )
      );
    };

    const handleNewDeposit = () => {
      fetchTransactions();
    };

    window.addEventListener("master_smm:admin_deposit_updated", handleDepositUpdate);
    window.addEventListener("master_smm:admin_deposit_created", handleNewDeposit);

    return () => {
      window.removeEventListener("master_smm:admin_deposit_updated", handleDepositUpdate);
      window.removeEventListener("master_smm:admin_deposit_created", handleNewDeposit);
    };
  }, [page, statusFilter, itemsPerPage]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTransactions();
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    toast.success("Tersalin", `${label} berhasil disalin`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const openEditModal = (tx: CryptomusTx) => {
    if (isCryptomusEditDisabled(tx.payment_status)) {
      toast.error(
        "Edit Dinonaktifkan",
        `Transaksi dengan status "${tx.payment_status}" sudah final dan tidak dapat diedit.`
      );
      return;
    }
    setEditModalTx(tx);
    setEditStatus(tx.payment_status || "pending");
    setEditAmount(String(tx.amount || ""));
    setEditTxid(tx.txid || "");
    setEditCreditBalance(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalTx) return;

    setIsSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/cryptomus/history/${editModalTx.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_status: editStatus,
          amount: parseFloat(editAmount) || Number(editModalTx.amount),
          txid: editTxid.trim() || null,
          credit_balance: editCreditBalance,
        }),
      });

      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil", "Status dan data transaksi berhasil diperbarui");
        setEditModalTx(null);
        fetchTransactions();
      } else {
        toast.error("Gagal", json.message || "Gagal memperbarui transaksi");
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan", "Gagal menghubungi server");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModalTx) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/cryptomus/history/${deleteModalTx.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success("Berhasil", "Transaksi deposit berhasil dihapus");
        setDeleteModalTx(null);
        fetchTransactions();
      } else {
        toast.error("Gagal Menghapus", json.message);
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan", "Gagal menghubungi server");
    } finally {
      setIsDeleting(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "paid" || s === "paid_over") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-zinc-900" />
          <span>Lunas ({status})</span>
        </span>
      );
    }
    if (s === "pending" || s === "check" || s === "process") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Menunggu</span>
        </span>
      );
    }
    if (s === "expired" || s === "cancel" || s === "fail") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3 text-rose-600" />
          <span>{status}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-[#e4e4e7]">
        <AlertTriangle className="w-3 h-3" />
        <span>{status}</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Transactions Table */}
      <section className="adm-tablecard" aria-label="Riwayat Deposit Cryptomus">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Riwayat Deposit</h2>
            <span className="adm-tablecard__count">{total}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchTransactions()}
              disabled={isLoading}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Segarkan"
              aria-label="Segarkan"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <Link href="/admin/cryptomus/setup" className="adm-btn adm-btn--sm">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Pengaturan Gateway</span>
            </Link>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter status transaksi">
            {[
              { key: "all", label: "Semua" },
              { key: "paid", label: "Paid" },
              { key: "pending", label: "Pending" },
              { key: "cancel", label: "Cancel" },
              { key: "expired", label: "Expired" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`adm-tab ${statusFilter === tab.key ? "is-active" : ""}`}
              >
                <span>{tab.label}</span>
                {tab.key === "all" && <span className="adm-tab__count">{total}</span>}
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="adm-search">
                <Search aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Order ID, TXID, atau koin..."
                  aria-label="Cari transaksi"
                />
              </div>
              <button type="submit" className="adm-btn adm-btn--sm">
                Cari
              </button>
            </form>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data riwayat transaksi...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Coins />
              </span>
              <b>Belum ada transaksi Cryptomus</b>
              <p>Transaksi deposit kripto dari pengguna akan tercatat otomatis di sini.</p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Order ID / User</th>
                  <th>Nominal</th>
                  <th>Kripto</th>
                  <th>Status</th>
                  <th>TXID</th>
                  <th>Waktu</th>
                  <th className="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="font-medium">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="">
                      <div className="font-mono font-bold text-zinc-900">{tx.order_id}</div>
                      {tx.user ? (
                        <div className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3 text-zinc-900" />
                          <span>@{tx.user.username}</span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-zinc-400">ID #{tx.user_id || "-"}</div>
                      )}
                    </td>
                    <td className="font-bold text-zinc-900">
                      ${Number(tx.amount).toFixed(2)}{" "}
                      <span className="text-[11px] text-zinc-500 font-semibold">{tx.currency}</span>
                    </td>
                    <td className="">
                      {tx.crypto_currency ? (
                        <span className="font-bold text-emerald-600 font-mono">
                          {tx.crypto_amount ? `${tx.crypto_amount} ` : ""}
                          {tx.crypto_currency}
                        </span>
                      ) : (
                        <span className="text-zinc-400">-</span>
                      )}
                    </td>
                    <td className="">
                      {renderStatusBadge(tx.payment_status)}
                    </td>
                    <td>
                      {tx.txid ? (
                        <span className="max-w-[120px] truncate font-mono text-xs text-zinc-600" title={tx.txid}>
                          {tx.txid}
                        </span>
                      ) : (
                        <span className="text-[11px] italic text-zinc-400">Tanpa TXID</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-zinc-500">
                      {new Date(tx.create_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    {/* Action Column */}
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Link
                          href={`/admin/cryptomus/history/${tx.id}/invoice`}
                          className="adm-iconbtn"
                          title="Lihat Faktur Pembayaran Resmi"
                          aria-label={`Lihat faktur ${tx.order_id}`}
                        >
                          <FileText />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDetailModalTx(tx)}
                          title="Lihat Detail Transaksi"
                          className="adm-iconbtn"
                          aria-label={`Lihat detail transaksi ${tx.order_id}`}
                        >
                          <Eye />
                        </button>

                        {isCryptomusEditDisabled(tx.payment_status) ? (
                          <button
                            type="button"
                            disabled
                            title={`Edit dinonaktifkan: status "${tx.payment_status}" sudah final`}
                            className="adm-iconbtn opacity-40 cursor-not-allowed"
                          >
                            <Edit />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(tx)}
                            title="Edit Transaksi"
                            className="adm-iconbtn"
                            aria-label={`Edit transaksi ${tx.order_id}`}
                          >
                            <Edit />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteModalTx(tx)}
                          title="Hapus Transaksi"
                          className="adm-iconbtn adm-iconbtn--danger"
                          aria-label={`Hapus transaksi ${tx.order_id}`}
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
          currentPage={page}
          totalPages={Math.max(1, Math.ceil(total / itemsPerPage))}
          totalItems={total}
          itemsPerPage={itemsPerPage}
          onPageChange={setPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setPage(1);
          }}
        />
      </section>

      {/* DETAIL MODAL */}
      {detailModalTx && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="adm-modal-head adm-modal-head--center sticky top-0 z-10 bg-white">
              <div className="flex items-center gap-2.5">
                <span className="adm-modal-head__icon">
                  <Coins />
                </span>
                <div>
                  <h3 className="adm-modal-title font-mono">
                    {detailModalTx.order_id}
                  </h3>
                  <p className="adm-modal-sub">Detail Deposit Cryptomus</p>
                </div>
              </div>
              <button
                onClick={() => setDetailModalTx(null)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <div className="adm-modal-body text-xs">
            {/* Quick Status Banner */}
            <div className="adm-subcard flex-row items-center justify-between p-3.5">
              <div>
                <p className="text-xs text-zinc-400 font-medium">Status Pembayaran</p>
                <div className="mt-1">{renderStatusBadge(detailModalTx.payment_status)}</div>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400 font-medium">Nominal Transaksi</p>
                <p className="text-xl font-black text-zinc-900 mt-0.5">
                  ${Number(detailModalTx.amount).toFixed(2)}{" "}
                  <span className="text-xs text-zinc-500 font-bold">{detailModalTx.currency}</span>
                </p>
              </div>
            </div>

            {/* Key-Value Details */}
            <div className="space-y-2.5 text-xs divide-y divide-[#f0f0f2]">
              <div className="pt-2 flex justify-between">
                <span className="text-zinc-500">Kripto / Nominal:</span>
                <span className="font-bold font-mono text-emerald-700">
                  {detailModalTx.crypto_amount ? `${detailModalTx.crypto_amount} ` : ""}
                  {detailModalTx.crypto_currency || "-"}
                </span>
              </div>

              <div className="pt-2 flex justify-between items-center">
                <span className="text-zinc-500">Order ID:</span>
                <div className="flex items-center gap-1 font-mono font-bold text-zinc-900">
                  <span>{detailModalTx.order_id}</span>
                  <button
                    onClick={() => copyToClipboard(detailModalTx.order_id, "Order ID")}
                    className="adm-iconbtn adm-iconbtn--xs"
                    aria-label="Salin Order ID"
                  >
                    {copiedKey === "Order ID" ? <Check /> : <Copy />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center">
                <span className="text-zinc-500">TXID Hash:</span>
                <div className="flex items-center gap-1 font-mono text-zinc-800 max-w-[240px]">
                  {detailModalTx.txid ? (
                    <>
                      <span className="truncate">{detailModalTx.txid}</span>
                      <button
                        onClick={() => copyToClipboard(detailModalTx.txid!, "TXID")}
                        className="adm-iconbtn adm-iconbtn--xs shrink-0"
                        aria-label="Salin TXID"
                      >
                        {copiedKey === "TXID" ? <Check /> : <Copy />}
                      </button>
                    </>
                  ) : (
                    <span className="text-zinc-400">-</span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-between">
                <span className="text-zinc-500">Pengguna Terkait:</span>
                <span className="font-semibold text-zinc-900">
                  {detailModalTx.user
                    ? `@${detailModalTx.user.username} (${detailModalTx.user.email})`
                    : `User ID #${detailModalTx.user_id || "-"}`}
                </span>
              </div>

              <div className="pt-2 flex justify-between">
                <span className="text-zinc-500">Tanggal Faktur:</span>
                <span className="text-zinc-700">
                  {new Date(detailModalTx.create_at).toLocaleString("id-ID", {
                    dateStyle: "full",
                    timeStyle: "medium",
                  })}
                </span>
              </div>

              <div className="pt-2 flex justify-between items-center">
                <span className="text-zinc-500">Faktur Resmi:</span>
                <Link
                  href={`/admin/cryptomus/history/${detailModalTx.id}/invoice`}
                  className="inline-flex items-center gap-1 text-zinc-900 hover:text-zinc-900 font-bold text-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Buka Halaman Faktur</span>
                </Link>
              </div>
            </div>

            </div>

            {/* Modal Actions */}
            <div className="adm-modal-foot">
              <Link
                href={`/admin/cryptomus/history/${detailModalTx.id}`}
                className="text-xs text-zinc-900 hover:text-zinc-900 font-bold inline-flex items-center gap-1"
              >
                <span>Lihat Halaman Penuh</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <div className="flex items-center gap-2">
                {isCryptomusEditDisabled(detailModalTx.payment_status) ? (
                  <button
                    type="button"
                    disabled
                    title={`Edit dinonaktifkan: status "${detailModalTx.payment_status}" sudah final`}
                    className="adm-btn adm-btn--sm"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit (Terkunci)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const txToEdit = detailModalTx;
                      setDetailModalTx(null);
                      openEditModal(txToEdit);
                    }}
                    className="adm-btn adm-btn--ghost"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailModalTx(null)}
                  className="adm-btn adm-btn--sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUICK EDIT MODAL */}
      {editModalTx && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-lg w-full overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <div className="flex items-center gap-2.5">
                <span className="adm-modal-head__icon text-amber-600">
                  <Edit />
                </span>
                <div>
                  <h3 className="adm-modal-title">
                    Edit Transaksi #{editModalTx.order_id}
                  </h3>
                  <p className="adm-modal-sub">Ubah status, nominal, atau blockchain hash</p>
                </div>
              </div>
              <button
                onClick={() => setEditModalTx(null)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="adm-modal-body text-xs">
              <div>
                <label className="adm-label">
                  Status Pembayaran
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="adm-select font-bold"
                >
                  <option value="pending">Menunggu Pembayaran (Pending)</option>
                  <option value="check">Pengecekan Blockchain (Check)</option>
                  <option value="process">Sedang Diproses (Process)</option>
                  <option value="paid">Lunas (Paid)</option>
                  <option value="paid_over">Kelebihan Bayar (Paid Over)</option>
                  <option value="cancel">Dibatalkan (Cancel)</option>
                  <option value="fail">Gagal (Fail)</option>
                  <option value="expired">Kedaluwarsa (Expired)</option>
                </select>
              </div>

              <div>
                <label className="adm-label">
                  Nominal Faktur (${editModalTx.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="adm-input font-bold"
                />
              </div>

              <div>
                <label className="adm-label">
                  Blockchain TXID Hash
                </label>
                <input
                  type="text"
                  value={editTxid}
                  onChange={(e) => setEditTxid(e.target.value)}
                  placeholder="0x938abc48..."
                  className="adm-input is-mono"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editCreditBalance}
                    onChange={(e) => setEditCreditBalance(e.target.checked)}
                    className="adm-check mt-0.5"
                  />
                  <span className="text-xs text-zinc-600">
                    Otomatis tambahkan saldo ke pengguna jika status diubah ke <strong>Lunas (Paid)</strong>
                  </span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-[#f0f0f2]">
                <Link
                  href={`/admin/cryptomus/history/${editModalTx.id}/edit`}
                  className="text-xs text-zinc-500 hover:text-zinc-800 font-bold underline"
                >
                  Buka Form Lengkap
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditModalTx(null)}
                    disabled={isSavingEdit}
                    className="adm-btn adm-btn--sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEdit}
                    className="adm-btn adm-btn--primary"
                  >
                    {isSavingEdit ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>Simpan</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalTx && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-md w-full overflow-hidden">
            <div className="adm-modal-body text-center items-center">
              <span className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </span>
              <div>
                <h3 className="adm-modal-title">Konfirmasi Hapus Transaksi</h3>
                <p className="adm-modal-sub leading-relaxed mt-1">
                  Apakah Anda yakin ingin menghapus transaksi deposit{" "}
                  <strong className="text-zinc-800 font-mono">{deleteModalTx.order_id}</strong>?
                  Data yang dihapus tidak dapat dipulihkan.
                </p>
              </div>
            </div>
            <div className="adm-modal-foot">
              <button
                type="button"
                onClick={() => setDeleteModalTx(null)}
                disabled={isDeleting}
                className="adm-btn flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="adm-btn adm-btn--danger-solid flex-1"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
