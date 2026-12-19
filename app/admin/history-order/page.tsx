"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Database,
  Server,
  RefreshCw,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ArrowUpDown,
  ExternalLink,
  Download,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  User,
  DollarSign,
  Layers,
  Globe,
  Shield,
  Sparkles,
  SlidersHorizontal,
  Edit,
  Loader2,
  X,
  FileText,
  Activity,
  ArrowRight,
  Zap,
  RotateCcw,
  Radio,
} from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";

interface EnrichedOrder {
  id: number;
  uuid_user: string;
  uuid_api_provider: string | null;
  service_id: string;
  invoice: string;
  order_id: string | null;
  amount: number;
  price_api: number;
  price_sale: number;
  target: string;
  remains: number;
  start: number;
  refill: boolean;
  status: string;
  callback_url?: string | null;
  callback_status?: string | null;
  user_callback_url?: string | null;
  server_area?: string | null;
  refund_amount?: number;
  refunded?: boolean;
  create_at: string;
  update_at: string;
  user_username: string;
  user_email?: string | null;
  user_level?: string | null;
  user_server_area?: string | null;
  service_name: string;
  category_name: string;
  provider_name?: string | null;
  profit: number;
}

interface ServerInfo {
  id: string;
  group: string;
  regionName: string;
  flag: string;
  isOnline: boolean;
  pingMs: number | null;
  ordersCount: number;
}

interface Metrics {
  totalOrders: number;
  totalOmset: number;
  totalModal: number;
  totalProfit: number;
  serverCounts: Record<string, number>;
  statusCounts: Record<string, number>;
}

export default function AdminHistoryOrderPage() {
  const { toast } = useToast();

  // State
  const [orders, setOrders] = useState<EnrichedOrder[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [activeServers, setActiveServers] = useState<ServerInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Pagination
  const [serverNode, setServerNode] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  // Modals
  const [selectedOrder, setSelectedOrder] = useState<EnrichedOrder | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStatus, setEditStatus] = useState("");
  const [editRemains, setEditRemains] = useState<number | string>("");
  const [editStart, setEditStart] = useState<number | string>("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Copied state tracker
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Syncing state with Provider API
  const [syncingInvoices, setSyncingInvoices] = useState<Set<string>>(new Set());
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const fetchOrders = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        serverNode,
        status: statusFilter,
        search: debouncedSearch,
      });

      const res = await fetch(`/api/admin/history-order?${params.toString()}`);
      const json = await res.json();

      if (json.success) {
        setOrders(json.data || []);
        setMetrics(json.metrics || null);
        setActiveServers(json.activeServers || []);
        setTotalPages(json.pagination?.totalPages || 1);
        setTotalOrders(json.pagination?.total || 0);
      } else {
        toast.error("Gagal Memuat Data", json.message || "Gagal mengambil data pesanan MongoDB.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Koneksi Terputus", "Tidak dapat terhubung ke server API.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [page, limit, serverNode, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchOrders();

    const handleOrderUpdate = (e: any) => {
      const data = e.detail;
      if (!data?.invoice) return;
      setOrders((prev) =>
        prev.map((o) =>
          o.invoice === data.invoice
            ? {
                ...o,
                status: data.status,
                remains: data.remains !== undefined ? Number(data.remains) : o.remains,
                start: data.start !== undefined ? Number(data.start) : o.start,
                refunded: data.refunded !== undefined ? data.refunded : o.refunded,
                refund_amount: data.refund_amount !== undefined ? data.refund_amount : o.refund_amount,
              }
            : o
        )
      );
    };

    const handleNewOrder = (e: any) => {
      const data = e.detail;
      if (data?.invoice) {
        setMetrics((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            totalOrders: prev.totalOrders + 1,
            totalOmset: prev.totalOmset + Number(data.price_sale || 0),
          };
        });
      }
      fetchOrders(true);
    };

    window.addEventListener("master_smm:admin_order_updated", handleOrderUpdate);
    window.addEventListener("master_smm:admin_order_created", handleNewOrder);

    return () => {
      window.removeEventListener("master_smm:admin_order_updated", handleOrderUpdate);
      window.removeEventListener("master_smm:admin_order_created", handleNewOrder);
    };
  }, [fetchOrders]);

  const handleCopy = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(text);
      toast.success("Tersalin", `${label} berhasil disalin ke clipboard.`);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleOpenEdit = (order: EnrichedOrder) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditRemains(order.remains);
    setEditStart(order.start);
    setIsEditModalOpen(true);
  };

  const handleSaveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setIsUpdating(true);

    try {
      const res = await fetch("/api/admin/history-order", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice: selectedOrder.invoice,
          status: editStatus,
          remains: Number(editRemains),
          start: Number(editStart),
          server_area: selectedOrder.server_area,
          send_callback: true,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal memperbarui status");
      }

      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("last_admin_manual_invoice", selectedOrder.invoice);
          setTimeout(() => sessionStorage.removeItem("last_admin_manual_invoice"), 3000);
        } catch {}
      }

      toast.success("Status Diperbarui", json.message);
      setIsEditModalOpen(false);
      fetchOrders(true);
    } catch (err) {
      toast.error("Gagal Menyimpan", err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setIsUpdating(false);
    }
  };

  /**
   * Syncs single order status directly with Provider API and refunds user balance if canceled/partial
   */
  const handleSyncProviderStatus = async (order: EnrichedOrder) => {
    if (!order.order_id) {
      toast.warning(
        "Tidak Ada Order ID",
        "Pesanan ini belum memiliki Order ID dari Provider API."
      );
      return;
    }

    setSyncingInvoices((prev) => new Set(prev).add(order.invoice));
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_admin_manual_invoice", order.invoice);
    }

    try {
      const res = await fetch("/api/admin/history-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice: order.invoice,
          server_area: order.server_area,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal sinkronisasi dengan server provider");
      }

      toast.success("Status Diperbarui", json.message);

      // If detail modal is currently showing this order, update its content in real-time
      if (selectedOrder && selectedOrder.invoice === order.invoice && json.data) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: json.data.newStatus,
                remains: json.data.remains ?? prev.remains,
                start: json.data.start ?? prev.start,
                refund_amount: json.data.refund?.totalRefundDue ?? prev.refund_amount,
                refunded: (json.data.refund?.totalRefundDue || 0) > 0,
              }
            : null
        );
      }

      // Also update edit modal inputs if open
      if (isEditModalOpen && selectedOrder && selectedOrder.invoice === order.invoice && json.data) {
        setEditStatus(json.data.newStatus);
        if (json.data.remains !== undefined) setEditRemains(json.data.remains);
        if (json.data.start !== undefined) setEditStart(json.data.start);
      }

      fetchOrders(true);
    } catch (err) {
      toast.error(
        "Gagal Sinkronisasi",
        err instanceof Error ? err.message : "Terjadi kesalahan saat memeriksa status provider"
      );
    } finally {
      setSyncingInvoices((prev) => {
        const next = new Set(prev);
        next.delete(order.invoice);
        return next;
      });
    }
  };

  /**
   * Bulk sync all visible active/pending/processing orders on this page
   */
  const handleSyncAllVisible = async () => {
    const validInvoices = orders
      .filter((o) => o.order_id && o.status !== "Completed" && o.status !== "Canceled")
      .map((o) => o.invoice);

    if (validInvoices.length === 0) {
      toast.info(
        "Tidak Ada Pesanan Aktif",
        "Semua pesanan yang tampil sudah selesai/dibatalkan atau belum memiliki Order ID provider."
      );
      return;
    }

    setIsBulkSyncing(true);
    try {
      const res = await fetch("/api/admin/history-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoices: validInvoices,
          server_area: serverNode !== "ALL" ? serverNode : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal sinkronisasi massal");
      }

      toast.success("Sinkronisasi Selesai", json.message);
      fetchOrders(true);
    } catch (err) {
      toast.error(
        "Gagal Sinkronisasi Massal",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setIsBulkSyncing(false);
    }
  };

  const handleExportCSV = () => {
    if (orders.length === 0) {
      toast.info("Data Kosong", "Tidak ada data pesanan untuk diekspor.");
      return;
    }

    const headers = [
      "Invoice",
      "Order ID",
      "Username",
      "Email",
      "Node Server",
      "Layanan",
      "Kategori",
      "Provider",
      "Target",
      "Jumlah",
      "Modal ($)",
      "Jual ($)",
      "Laba ($)",
      "Status",
      "Tanggal",
    ];

    const rows = orders.map((o) => [
      `"${o.invoice}"`,
      `"${o.order_id || "-"}"`,
      `"${o.user_username}"`,
      `"${o.user_email || "-"}"`,
      `"${o.server_area || "-"}"`,
      `"${o.service_name.replace(/"/g, '""')}"`,
      `"${o.category_name.replace(/"/g, '""')}"`,
      `"${o.provider_name || "-"}"`,
      `"${o.target.replace(/"/g, '""')}"`,
      o.amount,
      o.price_api,
      o.price_sale,
      o.profit,
      `"${o.status}"`,
      `"${new Date(o.create_at).toLocaleString("id-ID")}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `orders_mongodb_${serverNode}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success("Ekspor Berhasil", "File CSV pesanan berhasil diunduh.");
  };

  const getStatusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "completed" || s === "success") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-zinc-900" />
          <span>Completed</span>
        </span>
      );
    }
    if (s === "processing" || s === "in progress") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 animate-pulse" />
          <span>{status}</span>
        </span>
      );
    }
    if (s === "pending") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Pending</span>
        </span>
      );
    }
    if (s === "partial") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          <span>Partial</span>
        </span>
      );
    }
    if (s === "canceled" || s === "cancelled" || s === "failed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3 text-rose-600" />
          <span>Canceled</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-[#e4e4e7]">
        <span>{status}</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Overview Stat KPI Cards */}
      <div className="adm-figures">
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Pesanan</p>
            <span className="adm-figure__icon"><Layers /></span>
          </div>
          <div className="adm-figure__value">
            {(metrics?.totalOrders ?? totalOrders).toLocaleString()}
          </div>
          <div className="adm-figure__meta">
            {serverNode === "ALL" ? "Semua Klaster MongoDB" : `Klaster ${serverNode}`}
          </div>
        </div>

        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Omset</p>
            <span className="adm-figure__icon"><DollarSign /></span>
          </div>
          <div className="adm-figure__value">
            ${Number(metrics?.totalOmset ?? 0).toFixed(2)}
          </div>
          <div className="adm-figure__meta">Volume penjualan kotor</div>
        </div>

        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Modal Provider</p>
            <span className="adm-figure__icon"><Shield /></span>
          </div>
          <div className="adm-figure__value">
            ${Number(metrics?.totalModal ?? 0).toFixed(2)}
          </div>
          <div className="adm-figure__meta">Biaya ke provider API</div>
        </div>

        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Laba Bersih</p>
            <span className="adm-figure__icon"><Sparkles /></span>
          </div>
          <div className="adm-figure__value text-emerald-700">
            ${Number(metrics?.totalProfit ?? 0).toFixed(2)}
          </div>
          <div className="adm-figure__meta">Margin keuntungan bersih</div>
        </div>
      </div>

      {/* Orders Table Card */}
      <section className="adm-tablecard" aria-label="Riwayat Pesanan">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Riwayat Pesanan</h2>
            <span className="adm-tablecard__count">{totalOrders}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchOrders(true)}
              disabled={isLoading || isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Segarkan data transaksi dari seluruh database"
              aria-label="Segarkan data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="adm-btn adm-btn--sm"
              title="Unduh data dalam format CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Tier 2: Quick Actions */}
        <div className="adm-quickbar">
          <div className="adm-quickbar__inner">
            <span className="adm-quickbar__label">Aksi Cepat</span>
            <button
              type="button"
              onClick={handleSyncAllVisible}
              disabled={isLoading || isBulkSyncing}
              className="adm-btn adm-btn--xsm"
              title="Perbarui status semua pesanan aktif dari Provider API & refund otomatis"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBulkSyncing ? "animate-spin" : ""}`} />
              <span>{isBulkSyncing ? "Menyinkronkan..." : "Sinkron Provider"}</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter status pesanan">
            {[
              { key: "ALL", label: "Semua" },
              { key: "Pending", label: "Pending" },
              { key: "Processing", label: "Processing" },
              { key: "In progress", label: "In progress" },
              { key: "Completed", label: "Completed" },
              { key: "Partial", label: "Partial" },
              { key: "Canceled", label: "Canceled" },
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
                {tab.key === "ALL" && (
                  <span className="adm-tab__count">{totalOrders}</span>
                )}
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={serverNode}
              onChange={(e) => {
                setServerNode(e.target.value);
                setPage(1);
              }}
              className="adm-select-sm"
              aria-label="Filter klaster server"
            >
              <option value="ALL">Semua Klaster ({metrics?.totalOrders ?? totalOrders})</option>
              {activeServers.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.flag} {srv.id} ({srv.isOnline ? "Online" : "Offline"}) - {srv.ordersCount}
                </option>
              ))}
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari Invoice (INV-...), Order ID, Target, Username..."
                aria-label="Cari pesanan"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <b>Memindai data pesanan dari seluruh klaster MongoDB...</b>
            </div>
          ) : orders.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Database />
              </span>
              <b>Tidak ada transaksi ditemukan</b>
              <p>
                {debouncedSearch || statusFilter !== "ALL" || serverNode !== "ALL"
                  ? "Coba ubah kata kunci pencarian atau filter server/status."
                  : "Belum ada pesanan yang masuk ke klaster database MongoDB."}
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Invoice &amp; ID</th>
                  <th>Pengguna</th>
                  <th>Node Server</th>
                  <th>Layanan &amp; Target</th>
                  <th className="text-center">Jumlah</th>
                  <th>Harga Modal ($)</th>
                  <th>Harga Jual ($)</th>
                  <th>Laba ($)</th>
                  <th>Status</th>
                  <th className="text-right">Waktu</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.invoice}>
                    {/* Invoice & Order ID */}
                    <td>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-zinc-900">
                          {ord.invoice}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(ord.invoice, "Invoice")}
                          className="text-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"
                          title="Salin Invoice"
                        >
                          {copiedKey === ord.invoice ? (
                            <Check className="w-3.5 h-3.5 text-zinc-900" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      {ord.order_id && (
                        <span className="mt-0.5 block font-mono text-[10px] text-zinc-400">
                          API ID: {ord.order_id}
                        </span>
                      )}
                    </td>

                    {/* Pengguna */}
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-zinc-100 border border-[#e4e4e7] flex items-center justify-center font-bold text-zinc-900 text-[11px]">
                          {ord.user_username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-900">{ord.user_username}</p>
                          <span className="block max-w-[120px] truncate text-[10px] text-zinc-400">
                            {ord.user_email || `UUID: ${ord.uuid_user.slice(0, 8)}...`}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Node Server MongoDB */}
                    <td>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e4e7] bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                        <Server className="w-3 h-3 text-zinc-900" />
                        <span>{ord.server_area || "SG_1"}</span>
                      </span>
                    </td>

                    {/* Layanan & Target */}
                    <td className="max-w-xs">
                      <p className="truncate text-xs font-semibold text-zinc-900" title={ord.service_name}>
                        {ord.service_name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] text-zinc-500">
                        <span className="text-zinc-400">Target:</span>
                        <span className="max-w-[160px] truncate" title={ord.target}>
                          {ord.target}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(ord.target, "Target")}
                          className="ml-1 shrink-0 text-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"
                          title="Salin Target"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                    {/* Jumlah */}
                    <td className="text-center font-mono font-semibold text-zinc-900">
                      {ord.amount.toLocaleString()}
                    </td>

                    {/* Harga Modal */}
                    <td className="font-mono text-zinc-500">
                      ${Number(ord.price_api || 0).toFixed(4)}
                    </td>

                    {/* Harga Jual */}
                    <td className="font-mono font-semibold text-zinc-900">
                      ${Number(ord.price_sale || 0).toFixed(4)}
                    </td>

                    {/* Laba */}
                    <td className="font-mono font-semibold text-emerald-700">
                      +${Number(ord.profit || 0).toFixed(4)}
                    </td>

                    {/* Status */}
                    <td>
                      {getStatusBadge(ord.status)}
                      {ord.refund_amount !== undefined && ord.refund_amount > 0 && (
                        <span
                          className="mt-1 inline-flex w-fit items-center gap-1 rounded-md border border-rose-200/80 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-600"
                          title="Sebagian atau seluruh saldo telah dikembalikan ke balance pengguna"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Refund ${Number(ord.refund_amount).toFixed(4)}</span>
                        </span>
                      )}
                      {(ord.callback_url || ord.user_callback_url) && (
                        <span
                          className={`mt-1 inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                            ord.callback_status === "sent"
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : ord.callback_status?.startsWith("failed")
                              ? "border border-rose-200 bg-rose-50 text-rose-700"
                              : "border border-[#e4e4e7] bg-zinc-100 text-zinc-600"
                          }`}
                          title={`Callback URL: ${ord.callback_url || ord.user_callback_url}`}
                        >
                          <Radio className="w-2.5 h-2.5" />
                          <span>
                            CB:{" "}
                            {ord.callback_status === "sent"
                              ? "Terkirim"
                              : ord.callback_status?.startsWith("failed")
                              ? "Gagal"
                              : "Tersedia"}
                          </span>
                        </span>
                      )}
                    </td>

                    {/* Waktu */}
                    <td className="whitespace-nowrap text-right text-xs text-zinc-500">
                      {new Date(ord.create_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>

                    {/* Aksi */}
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleSyncProviderStatus(ord)}
                          disabled={!ord.order_id || syncingInvoices.has(ord.invoice)}
                          className="adm-iconbtn disabled:opacity-40 disabled:cursor-not-allowed"
                          title={
                            ord.order_id
                              ? `Perbarui status langsung dari Provider (${ord.provider_name || "API"}) & refund otomatis jika cancel/partial`
                              : "Pesanan ini belum memiliki Order ID dari provider"
                          }
                        >
                          <RefreshCw
                            className={syncingInvoices.has(ord.invoice) ? "animate-spin" : ""}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(ord);
                            setIsDetailModalOpen(true);
                          }}
                          className="adm-iconbtn"
                          title="Lihat Rincian Lengkap"
                        >
                          <Eye />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(ord)}
                          className="adm-iconbtn"
                          title="Ubah Status / Data"
                        >
                          <Edit />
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
          totalPages={Math.max(1, totalPages)}
          totalItems={totalOrders}
          itemsPerPage={limit}
          onPageChange={setPage}
          onItemsPerPageChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </section>

      {/* DETAIL MODAL */}
      {isDetailModalOpen && selectedOrder && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="adm-modal-head adm-modal-head--center sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <span className="adm-modal-head__icon">
                  <FileText />
                </span>
                <div>
                  <h3 className="adm-modal-title">Rincian Transaksi Pesanan</h3>
                  <p className="adm-modal-sub font-mono">{selectedOrder.invoice}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {getStatusBadge(selectedOrder.status)}
                <button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="adm-iconbtn"
                  aria-label="Tutup"
                >
                  <X />
                </button>
              </div>
            </div>

            {/* Grid Information */}
            <div className="adm-modal-body text-xs">
              {/* Box 1: Info Server MongoDB */}
              <div className="adm-subcard gap-2">
                <span className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-zinc-900" />
                  <span>Klaster Database MongoDB</span>
                </span>
                <div className="flex justify-between py-1 border-b border-[#f0f0f2]">
                  <span className="text-zinc-500">Node Server Area:</span>
                  <span className="font-bold text-zinc-900">{selectedOrder.server_area || "SG_1"}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#f0f0f2]">
                  <span className="text-zinc-500">Koleksi Dokumen:</span>
                  <span className="font-mono text-zinc-700 font-semibold">order_smm</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-zinc-500">ID Dokumen:</span>
                  <span className="font-mono text-zinc-700">#{selectedOrder.id}</span>
                </div>
              </div>

              {/* Box 2: Info Pengguna */}
              <div className="adm-subcard gap-2">
                <span className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-zinc-900" />
                  <span>Informasi Pemesan</span>
                </span>
                <div className="flex justify-between py-1 border-b border-[#f0f0f2]">
                  <span className="text-zinc-500">Username:</span>
                  <span className="font-bold text-zinc-900">{selectedOrder.user_username}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#f0f0f2]">
                  <span className="text-zinc-500">Email:</span>
                  <span className="text-zinc-700 truncate max-w-[160px]">{selectedOrder.user_email || "-"}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-zinc-500">UUID Pemesan:</span>
                  <span className="font-mono text-zinc-500 text-[10px] truncate max-w-[150px]">
                    {selectedOrder.uuid_user}
                  </span>
                </div>
              </div>

              {/* Box 3: Layanan & Provider */}
              <div className="adm-subcard gap-2 sm:col-span-2">
                <span className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-zinc-900" />
                  <span>Detail Layanan &amp; Provider API</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-zinc-500 block text-[11px]">Nama Layanan:</span>
                    <span className="font-bold text-zinc-900 block mt-0.5">{selectedOrder.service_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px]">Kategori:</span>
                    <span className="font-semibold text-zinc-800 block mt-0.5">{selectedOrder.category_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px]">API Provider:</span>
                    <span className="font-bold text-emerald-600 block mt-0.5">
                      {selectedOrder.provider_name || "Layanan Manual"}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px]">Provider Order ID:</span>
                    <span className="font-mono font-bold text-zinc-800 block mt-0.5">
                      {selectedOrder.order_id || "Belum ada / Manual"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Box 4: Finansial Transaksi */}
              <div className="adm-subcard gap-2 sm:col-span-2">
                <span className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-zinc-900" />
                  <span>Kalkulasi Biaya &amp; Keuntungan</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-lg bg-white border border-[#e4e4e7] p-2.5">
                    <span className="text-zinc-400 block text-[10px] uppercase font-bold">Jumlah Pesanan</span>
                    <span className="font-black text-zinc-900 text-sm font-mono mt-0.5 block">
                      {selectedOrder.amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-lg bg-white border border-[#e4e4e7] p-2.5">
                    <span className="text-zinc-400 block text-[10px] uppercase font-bold">Harga Modal</span>
                    <span className="font-bold text-zinc-700 text-sm font-mono mt-0.5 block">
                      ${Number(selectedOrder.price_api).toFixed(4)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-white border border-[#e4e4e7] p-2.5">
                    <span className="text-zinc-400 block text-[10px] uppercase font-bold">Harga Jual</span>
                    <span className="font-black text-zinc-900 text-sm font-mono mt-0.5 block">
                      ${Number(selectedOrder.price_sale).toFixed(4)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                    <span className="text-emerald-700 block text-[10px] uppercase font-bold">Laba Bersih</span>
                    <span className="font-black text-emerald-700 text-sm font-mono mt-0.5 block">
                      +${Number(selectedOrder.profit).toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Box 5: Target & Progres */}
              <div className="adm-subcard gap-2 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-900 text-xs">Target / Link Tujuan:</span>
                  <button
                    onClick={() => handleCopy(selectedOrder.target, "Target")}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-900 hover:underline cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin Target</span>
                  </button>
                </div>
                <div className="adm-codeblock">
                  {selectedOrder.target}
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                  <span>Start Count: <strong>{selectedOrder.start}</strong></span>
                  <span>Remains: <strong>{selectedOrder.remains}</strong></span>
                  <span>Refill: <strong>{selectedOrder.refill ? "Aktif" : "Non-Aktif"}</strong></span>
                </div>
              </div>

              {/* Box 6: Status Refund (Jika Ada) */}
              {selectedOrder.refund_amount !== undefined && selectedOrder.refund_amount > 0 && (
                <div className="adm-notice adm-notice--danger sm:col-span-2 items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <p className="font-bold text-rose-900 text-xs">Pengembalian Saldo Pengguna (Refund)</p>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        Saldo sebesar <strong>${Number(selectedOrder.refund_amount).toFixed(4)}</strong> telah berhasil dikembalikan ke akun pengguna @{selectedOrder.user_username}.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-black text-sm text-rose-700 bg-white/70 px-2 py-1 rounded-lg border border-rose-200">
                    +${Number(selectedOrder.refund_amount).toFixed(4)}
                  </span>
                </div>
              )}

              {/* Box 7: URL Callback Webhook */}
              {(selectedOrder.callback_url || selectedOrder.user_callback_url) && (
                <div className="adm-subcard gap-2 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-zinc-900" />
                      <span>URL Callback (IPN Webhook)</span>
                    </span>
                    {selectedOrder.callback_status && (
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                          selectedOrder.callback_status === "sent"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : selectedOrder.callback_status.startsWith("failed")
                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                            : "bg-zinc-200 text-zinc-700"
                        }`}
                      >
                        Status: {selectedOrder.callback_status}
                      </span>
                    )}
                  </div>
                  <div className="adm-codeblock">
                    {selectedOrder.callback_url || selectedOrder.user_callback_url}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="adm-modal-foot">
              <div>
                {selectedOrder.order_id && (
                  <button
                    type="button"
                    onClick={() => handleSyncProviderStatus(selectedOrder)}
                    disabled={syncingInvoices.has(selectedOrder.invoice)}
                    className="adm-btn adm-btn--primary"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        syncingInvoices.has(selectedOrder.invoice) ? "animate-spin" : ""
                      }`}
                    />
                    <span>
                      {syncingInvoices.has(selectedOrder.invoice)
                        ? "Menyinkronkan..."
                        : "Perbarui Status dari Provider"}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    handleOpenEdit(selectedOrder);
                  }}
                  className="adm-btn adm-btn--sm"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Ubah Manual</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="adm-btn adm-btn--sm adm-btn--ghost"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT STATUS MODAL */}
      {isEditModalOpen && selectedOrder && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-md w-full overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <div>
                <h3 className="adm-modal-title">Perbarui Status Pesanan</h3>
                <p className="adm-modal-sub font-mono">{selectedOrder.invoice}</p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            {/* Quick action: Sync directly from provider */}
            {selectedOrder.order_id && (
              <div className="adm-subcard flex-row items-center justify-between p-3">
                <div>
                  <p className="text-xs font-bold text-emerald-950">Ambil Status dari Provider</p>
                  <p className="text-[11px] text-emerald-600 font-mono">ID: {selectedOrder.order_id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSyncProviderStatus(selectedOrder)}
                  disabled={syncingInvoices.has(selectedOrder.invoice)}
                  className="adm-btn adm-btn--primary adm-btn--sm"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      syncingInvoices.has(selectedOrder.invoice) ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sinkronkan</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSaveOrderUpdate} className="adm-modal-body">
              <div>
                <label className="adm-label">
                  Pilih Status Baru
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="adm-select font-bold cursor-pointer"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="In progress">In progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Partial">Partial</option>
                  <option value="Canceled">Canceled</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="adm-label">
                    Start Count
                  </label>
                  <input
                    type="number"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="adm-input"
                  />
                </div>
                <div>
                  <label className="adm-label">
                    Remains (Sisa)
                  </label>
                  <input
                    type="number"
                    value={editRemains}
                    onChange={(e) => setEditRemains(e.target.value)}
                    className="adm-input"
                  />
                </div>
              </div>

              {/* Webhook Callback Otomatis Banner */}
              <div className="adm-subcard gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                    <Radio className="w-3.5 h-3.5 text-zinc-900" />
                    <span>Callback Webhook (Otomatis)</span>
                  </div>
                  {selectedOrder.callback_status && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                        selectedOrder.callback_status === "sent"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : selectedOrder.callback_status.startsWith("failed")
                          ? "bg-rose-100 text-rose-800 border border-rose-200"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      Status Terakhir: {selectedOrder.callback_status}
                    </span>
                  )}
                </div>

                {selectedOrder.callback_url || selectedOrder.user_callback_url ? (
                  <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                      <span
                        className="font-mono text-emerald-700 font-medium truncate"
                        title={selectedOrder.callback_url || selectedOrder.user_callback_url || ""}
                      >
                        {selectedOrder.callback_url || selectedOrder.user_callback_url}
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-100/70 border border-emerald-200 px-2 py-0.5 rounded-md font-bold shrink-0">
                      Auto Dispatch
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-400 italic pt-0.5">
                    Tidak ada URL callback webhook terdaftar pada pesanan maupun akun @{selectedOrder.user_username}.
                  </p>
                )}
              </div>

              {/* Dynamic Warning for Automatic Refunds */}
              {editStatus === "Canceled" && (
                <div className="adm-notice adm-notice--danger">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Pengembalian Saldo Otomatis (100%)</p>
                    <p className="text-[11px] mt-0.5">
                      Mengubah status ke <strong>Canceled</strong> akan mengembalikan seluruh saldo pesanan sebesar{" "}
                      <strong>${Number(selectedOrder.price_sale).toFixed(4)}</strong> ke akun pengguna @{selectedOrder.user_username}.
                    </p>
                  </div>
                </div>
              )}

              {editStatus === "Partial" && (
                <div className="adm-notice adm-notice--warning">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Pengembalian Saldo Proporsional (Partial)</p>
                    <p className="text-[11px] mt-0.5">
                      Mengubah status ke <strong>Partial</strong> akan mengembalikan sisa saldo sesuai jumlah yang belum dikerjakan (remains{" "}
                      <strong>{editRemains || 0}</strong> dari {selectedOrder.amount.toLocaleString()}) ke saldo pengguna @{selectedOrder.user_username}.
                    </p>
                  </div>
                </div>
              )}

              <div className="adm-notice">
                Perubahan status akan langsung disimpan ke dokumen <strong>order_smm</strong> pada klaster MongoDB node{" "}
                <strong>{selectedOrder.server_area || "SG_1"}</strong>.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="adm-btn adm-btn--ghost"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="adm-btn adm-btn--primary"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Perubahan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

