"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Coins,
  ExternalLink,
  Edit,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Loader2,
  User,
  Calendar,
  CreditCard,
  Hash,
  Globe,
  FileText,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { isCryptomusEditDisabled } from "@/lib/cryptomus-status";

interface TransactionDetail {
  id: number;
  uuid: string;
  order_id: string;
  user_id?: number | null;
  merchant_id?: string | null;
  amount: number;
  currency: string;
  crypto_amount?: number | null;
  crypto_currency?: string | null;
  payment_status: string;
  invoice_url?: string | null;
  txid?: string | null;
  raw_response?: string | null;
  create_at: string;
  update_at: string;
  user?: {
    id: number;
    uuid: string;
    username: string;
    email: string;
    name?: string | null;
    balance: number;
    server_area?: string | null;
  } | null;
}

export default function CryptomusHistoryDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { toast } = useToast();

  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const fetchDetail = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/cryptomus/history/${id}`);
      const json = await res.json();
      if (json.success && json.data) {
        setTx(json.data);
      } else {
        toast.error("Gagal", json.message || "Transaksi tidak ditemukan");
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Tidak dapat mengambil detail transaksi");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success("Tersalin", `${fieldName} disalin ke clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/cryptomus/history/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Berhasil", "Transaksi deposit berhasil dihapus");
        router.push("/admin/cryptomus/history");
      } else {
        toast.error("Gagal Menghapus", json.message);
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan", "Gagal menghubungi server");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "paid" || s === "paid_over") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-zinc-900" />
          <span>Lunas ({status.toUpperCase()})</span>
        </span>
      );
    }
    if (s === "pending" || s === "check" || s === "process") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>Menunggu Pembayaran ({status})</span>
        </span>
      );
    }
    if (s === "expired" || s === "cancel" || s === "fail") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3.5 h-3.5 text-rose-600" />
          <span>{status.toUpperCase()}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-zinc-100 text-zinc-700 border border-[#e4e4e7]">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>{status}</span>
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-900 mx-auto mb-3" />
        <p className="text-zinc-600 font-semibold">Memuat detail transaksi Cryptomus...</p>
      </div>
    );
  }

  if (!tx) {
    return (
      <div className="py-16 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-zinc-900">Transaksi Tidak Ditemukan</h2>
        <p className="text-zinc-500 text-sm">Data transaksi dengan ID #{id} tidak ada di database.</p>
        <Link
          href="/admin/cryptomus/history"
          className="adm-btn adm-btn--primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Riwayat</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="adm-detail">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/cryptomus/history" className="adm-backbtn" aria-label="Kembali ke riwayat transaksi">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/cryptomus/history">Cryptomus</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current font-mono">{tx.order_id}</span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="adm-pagehead__title">Detail Transaksi</h1>
              {renderStatusBadge(tx.payment_status)}
            </div>
            <p className="adm-pagehead__sub font-mono">{tx.order_id}</p>
          </div>
        </div>

        <div className="adm-pagehead__actions">
          <Link href={`/admin/cryptomus/history/${tx.id}/invoice`} className="adm-btn adm-btn--sm">
            <FileText className="w-3.5 h-3.5" />
            <span>Lihat Faktur</span>
          </Link>
          {isCryptomusEditDisabled(tx.payment_status) ? (
            <button
              type="button"
              disabled
              title={`Edit dinonaktifkan: status "${tx.payment_status}" sudah final`}
              className="adm-btn adm-btn--sm"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit (Terkunci)</span>
            </button>
          ) : (
            <Link href={`/admin/cryptomus/history/${tx.id}/edit`} className="adm-btn adm-btn--sm adm-btn--primary">
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Transaksi</span>
            </Link>
          )}
          <button type="button" onClick={() => setShowDeleteConfirm(true)} className="adm-btn adm-btn--sm adm-btn--danger">
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      </div>

      <div className="adm-detailgrid adm-detailgrid--main">
        <div className="adm-formpage">
          <section className="adm-panel">
            <div className="adm-panel__head">
              <h2><Coins /><span>Informasi Pembayaran</span></h2>
            </div>
            <div className="adm-panel__body">
              <div className="adm-grid-2">
                <div className="adm-notice adm-notice--info">
                  <div>
                    <b>Nominal Faktur (Fiat)</b>
                    <span className="block text-2xl font-bold tracking-tight text-[#09090b] mt-1 tabular-nums">
                      ${Number(tx.amount).toFixed(2)} <span className="text-sm font-semibold text-[#71717a]">{tx.currency}</span>
                    </span>
                  </div>
                </div>
                <div className="adm-notice adm-notice--success">
                  <div>
                    <b>Nominal Kripto</b>
                    <span className="block text-2xl font-bold tracking-tight text-[#065f46] mt-1 font-mono">
                      {tx.crypto_amount ? tx.crypto_amount : "-"} <span className="text-sm font-bold">{tx.crypto_currency || ""}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="adm-dl">
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Order ID</span>
                  <span className="adm-dl__val is-mono flex items-center gap-1.5">
                    <span>{tx.order_id}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(tx.order_id, "Order ID")}
                      className="adm-iconbtn"
                      aria-label="Salin Order ID"
                    >
                      {copiedField === "Order ID" ? <Check /> : <Copy />}
                    </button>
                  </span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Blockchain TXID / Hash</span>
                  <span className="adm-dl__val is-mono max-w-[280px] flex items-center gap-1.5">
                    {tx.txid ? (
                      <>
                        <span className="truncate" title={tx.txid}>{tx.txid}</span>
                        <button type="button" onClick={() => copyToClipboard(tx.txid!, "TXID")} className="adm-iconbtn shrink-0" aria-label="Salin TXID">
                          {copiedField === "TXID" ? <Check /> : <Copy />}
                        </button>
                      </>
                    ) : (
                      <span className="text-[#71717a]">-</span>
                    )}
                  </span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Merchant ID</span>
                  <span className="adm-dl__val is-mono">{tx.merchant_id || "-"}</span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Status Pembayaran</span>
                  <span className="adm-dl__val">{renderStatusBadge(tx.payment_status)}</span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Waktu Dibuat</span>
                  <span className="adm-dl__val">
                    {new Date(tx.create_at).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "medium" })}
                  </span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Terakhir Diperbarui</span>
                  <span className="adm-dl__val">
                    {new Date(tx.update_at).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "medium" })}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="adm-panel">
            <div className="adm-panel__head">
              <h2><FileText /><span>Raw Response Cryptomus (JSON)</span></h2>
              {tx.raw_response && (
                <button type="button" onClick={() => copyToClipboard(tx.raw_response!, "Raw JSON")} className="adm-btn adm-btn--sm">
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin JSON</span>
                </button>
              )}
            </div>
            <div className="adm-panel__body">
              {tx.raw_response ? (
                <pre className="adm-codeblock adm-codeblock--dark">
                  {(() => {
                    try {
                      return JSON.stringify(JSON.parse(tx.raw_response), null, 2);
                    } catch {
                      return tx.raw_response;
                    }
                  })()}
                </pre>
              ) : (
                <p className="text-xs text-[#71717a] italic">Tidak ada payload raw response tersimpan.</p>
              )}
            </div>
          </section>
        </div>

        <section className="adm-panel">
          <div className="adm-panel__head">
            <h2><User /><span>Pengguna / Pemilik Akun</span></h2>
          </div>
          <div className="adm-panel__body">
            {tx.user ? (
              <div className="flex flex-col gap-4">
                <div className="adm-notice adm-notice--info items-center">
                  <span className="w-10 h-10 rounded-full bg-[#09090b] text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {tx.user.username.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <b className="truncate">{tx.user.name || tx.user.username}</b>
                    <span className="truncate">@{tx.user.username}</span>
                  </div>
                </div>

                <div className="adm-dl">
                  <div className="adm-dl__row">
                    <span className="adm-dl__key">Email</span>
                    <span className="adm-dl__val truncate max-w-[180px]">{tx.user.email}</span>
                  </div>
                  <div className="adm-dl__row">
                    <span className="adm-dl__key">Saldo Akun</span>
                    <span className="adm-dl__val is-mono" style={{ color: "#047857" }}>${tx.user.balance.toFixed(2)}</span>
                  </div>
                  <div className="adm-dl__row">
                    <span className="adm-dl__key">Server Cluster</span>
                    <span className="adm-dl__val">{tx.user.server_area || "SG"}</span>
                  </div>
                  <div className="adm-dl__row">
                    <span className="adm-dl__key">User ID</span>
                    <span className="adm-dl__val is-mono">#{tx.user.id}</span>
                  </div>
                </div>

                <Link href={`/admin/user/${tx.user.id}/edit`} className="adm-btn w-full">
                  <span>Lihat Profil User</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="adm-tablecard__state">
                <span className="adm-tablecard__state-icon"><User /></span>
                <b>Tidak terhubung ke pengguna</b>
                <p>Guest / Anonymous ID: {tx.user_id || "null"}</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {showDeleteConfirm && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Konfirmasi hapus transaksi">
          <div className="adm-modal-panel max-w-md p-6 space-y-4" style={{ maxWidth: 420 }}>
            <div className="adm-tablecard__state-icon" style={{ background: "#fff1f2", color: "#e11d48" }}>
              <AlertTriangle />
            </div>
            <div className="text-center">
              <h3 className="text-base font-semibold text-[#09090b]">Konfirmasi Hapus Transaksi</h3>
              <p className="adm-tablecard__state p-0 mt-1 text-xs text-[#71717a] leading-relaxed">
                Apakah Anda yakin ingin menghapus transaksi deposit <strong className="font-mono text-[#09090b]">{tx.order_id}</strong>? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button type="button" onClick={() => setShowDeleteConfirm(false)} disabled={isDeleting} className="adm-btn flex-1">
                Batal
              </button>
              <button type="button" onClick={handleDelete} disabled={isDeleting} className="adm-btn adm-btn--danger-solid flex-1">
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
