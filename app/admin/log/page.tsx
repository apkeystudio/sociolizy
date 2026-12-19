"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ScrollText,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Filter,
  Users,
  Smartphone,
  Server,
  Loader2,
  Clock,
  Terminal,
  Copy,
  Check,
  ChevronRight,
  X,
} from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";

interface TraceLog {
  _id: string;
  type: "user" | "smm" | "mobile";
  action: string;
  status: "SUCCESS" | "FAILED" | "WARNING";
  status_code?: number;
  user_id?: string | number | null;
  username?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  endpoint: string;
  method: string;
  request_payload?: any;
  response_payload?: any;
  latency_ms?: number;
  error_message?: string | null;
  metadata?: Record<string, any>;
  create_at: string;
}

interface LogStats {
  total: number;
  userCount: number;
  smmCount: number;
  mobileCount: number;
  failedCount: number;
  successCount: number;
}

export default function AdminLogPage() {
  const { toast } = useToast();

  const [logs, setLogs] = useState<TraceLog[]>([]);
  const [stats, setStats] = useState<LogStats>({
    total: 0,
    userCount: 0,
    smmCount: 0,
    mobileCount: 0,
    failedCount: 0,
    successCount: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "user" | "smm" | "mobile">("all");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Detail Modal State
  const [selectedLog, setSelectedLog] = useState<TraceLog | null>(null);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const fetchLogs = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      else setIsRefreshing(true);

      try {
        const query = new URLSearchParams({
          page: String(currentPage),
          limit: String(itemsPerPage),
          type: activeTab,
          status: statusFilter,
          search: search.trim(),
        });

        const res = await fetch(`/api/admin/log?${query.toString()}`);
        const json = await res.json();

        if (json.success) {
          setLogs(json.data || []);
          if (json.pagination) {
            setTotalPages(json.pagination.totalPages || 1);
            setTotalItems(json.pagination.total || 0);
          }
          if (json.stats) {
            setStats(json.stats);
          }
        } else {
          toast.error("Gagal Memuat Log", json.message || "Gagal memuat log dari MongoDB.");
        }
      } catch (err: any) {
        toast.error("Kesalahan Jaringan", err?.message || "Terjadi kesalahan saat memuat log.");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [currentPage, itemsPerPage, activeTab, statusFilter, search, toast]
  );

  useEffect(() => {
    fetchLogs(true);
  }, [fetchLogs]);

  // Handle Generate Test Trace
  const handleCreateTestLog = async (type: string) => {
    try {
      const res = await fetch("/api/admin/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TEST_VERIFICATION",
          type,
          message: `Manual verification trace for ${type.toUpperCase()}`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Test Trace Berhasil", json.message);
        fetchLogs(false);
      } else {
        toast.error("Gagal", json.message);
      }
    } catch (err: any) {
      toast.error("Gagal", err?.message);
    }
  };

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "user":
        return {
          bg: "bg-zinc-100 text-zinc-700 border-[#e4e4e7]",
          icon: Users,
          label: "USER",
        };
      case "smm":
        return {
          bg: "bg-zinc-100 text-zinc-700 border-[#e4e4e7]",
          icon: Server,
          label: "SMM API",
        };
      case "mobile":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          icon: Smartphone,
          label: "MOBILE",
        };
      default:
        return {
          bg: "bg-zinc-50 text-zinc-700 border-[#e4e4e7]",
          icon: Terminal,
          label: type.toUpperCase(),
        };
    }
  };

  const getStatusBadge = (status: string, code?: number) => {
    if (status === "SUCCESS") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-zinc-900" />
          <span>{code || 200} SUCCESS</span>
        </span>
      );
    }
    if (status === "WARNING") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          <span>{code || 300} WARN</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3 text-rose-600" />
        <span>{code || 400} FAILED</span>
      </span>
    );
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-5">
      {/* 7-Day Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Log (7 Hari)</p>
            <span className="adm-figure__icon"><ScrollText /></span>
          </div>
          <div className="adm-figure__value">{stats.total.toLocaleString()}</div>
          <div className="adm-figure__meta">Rotasi otomatis 7 hari</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">User Activity</p>
            <span className="adm-figure__icon"><Users /></span>
          </div>
          <div className="adm-figure__value">{stats.userCount.toLocaleString()}</div>
          <div className="adm-figure__meta">Auth &amp; aktivitas</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">SMM API</p>
            <span className="adm-figure__icon"><Server /></span>
          </div>
          <div className="adm-figure__value">{stats.smmCount.toLocaleString()}</div>
          <div className="adm-figure__meta">/api/v1 calls</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Mobile API</p>
            <span className="adm-figure__icon"><Smartphone /></span>
          </div>
          <div className="adm-figure__value">{stats.mobileCount.toLocaleString()}</div>
          <div className="adm-figure__meta">Mobile client</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Gagal / Error</p>
            <span className="adm-figure__icon"><XCircle /></span>
          </div>
          <div className="adm-figure__value text-rose-700">{stats.failedCount.toLocaleString()}</div>
          <div className="adm-figure__meta">Status non-2xx</div>
        </div>
      </div>

      {/* Main Content Card */}
      <section className="adm-tablecard" aria-label="Log Sistem & Trace">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Log Sistem &amp; Trace</h2>
            <span className="adm-tablecard__count">{totalItems.toLocaleString()}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => fetchLogs(false)}
              disabled={isRefreshing || isLoading}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh log"
              aria-label="Refresh log"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => handleCreateTestLog(activeTab === "all" ? "user" : activeTab)}
              className="adm-btn adm-btn--sm"
              title="Buat trace uji coba ke MongoDB"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Test Trace</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter tipe log">
            {[
              { id: "all", label: "Semua Log", count: stats.total },
              { id: "user", label: "Pengguna (User)", count: stats.userCount },
              { id: "smm", label: "SMM API", count: stats.smmCount },
              { id: "mobile", label: "Mobile API", count: stats.mobileCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setCurrentPage(1);
                }}
                className={`adm-tab ${activeTab === tab.id ? "is-active" : ""}`}
              >
                <span>{tab.label}</span>
                <span className="adm-tab__count">{tab.count.toLocaleString()}</span>
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="adm-select-sm"
              aria-label="Filter status log"
            >
              <option value="ALL">Semua Status</option>
              <option value="SUCCESS">Success (2xx)</option>
              <option value="FAILED">Failed / Error</option>
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari username, IP, aksi, endpoint..."
                aria-label="Cari log"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat data trace dari MongoDB...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <ScrollText />
              </span>
              <b>Belum ada riwayat log</b>
              <p>
                Log aktivitas User, SMM API, dan Mobile API otomatis terekam di sini dan dirotasi per 7 hari.
              </p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Tipe</th>
                  <th>Aksi</th>
                  <th>Endpoint</th>
                  <th>Status</th>
                  <th>Pengguna</th>
                  <th>IP Client</th>
                  <th>Latency</th>
                  <th className="text-right">Detail</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const typeBadge = getTypeBadge(log.type);
                  const TypeIcon = typeBadge.icon;
                  return (
                    <tr key={log._id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {formatDate(log.create_at)}
                      </td>
                      <td className="whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeBadge.bg}`}
                        >
                          <TypeIcon className="w-2.5 h-2.5" />
                          <span>{typeBadge.label}</span>
                        </span>
                      </td>
                      <td className="font-semibold text-zinc-900 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="font-mono text-[11px] text-zinc-600 max-w-xs truncate">
                        <span className="font-bold text-zinc-400 mr-1">{log.method}</span>
                        <span>{log.endpoint}</span>
                      </td>
                      <td className="whitespace-nowrap">
                        {getStatusBadge(log.status, log.status_code)}
                      </td>
                      <td className="font-medium text-zinc-800 whitespace-nowrap">
                        {log.username || (log.user_id ? `ID #${log.user_id}` : "-")}
                      </td>
                      <td className="font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {log.ip || "-"}
                      </td>
                      <td className="font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {log.latency_ms !== undefined ? `${log.latency_ms} ms` : "-"}
                      </td>
                      <td className="whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="adm-btn adm-btn--xsm"
                          title="Lihat detail log"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setCurrentPage(1);
          }}
        />
      </section>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="adm-modal-title">{selectedLog.action}</h3>
                  {getStatusBadge(selectedLog.status, selectedLog.status_code)}
                </div>
                <p className="adm-modal-sub font-mono">
                  {selectedLog.method} {selectedLog.endpoint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <div className="adm-modal-body flex-1 overflow-y-auto text-xs">
              {/* Key metadata grid */}
              <div className="adm-subcard grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Tipe</span>
                  <span className="font-semibold text-zinc-800">{selectedLog.type.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Pengguna</span>
                  <span className="font-semibold text-zinc-800">{selectedLog.username || "-"}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">IP Client</span>
                  <span className="font-mono text-zinc-800">{selectedLog.ip || "-"}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Latency</span>
                  <span className="font-mono text-zinc-800">{selectedLog.latency_ms || 0} ms</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Timestamp</span>
                  <span className="font-mono text-zinc-700">{formatDate(selectedLog.create_at)}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">TTL Rotasi</span>
                  <span className="text-emerald-700 font-semibold">Aktif (Hapus otomatis per 7 hari)</span>
                </div>
              </div>

              {/* User Agent */}
              {selectedLog.user_agent && (
                <div>
                  <div className="text-[11px] font-bold text-[#52525b] mb-1">User Agent:</div>
                  <div className="adm-subcard p-2.5 font-mono text-[11px] text-zinc-600 break-all">
                    {selectedLog.user_agent}
                  </div>
                </div>
              )}

              {/* Error Message if any */}
              {selectedLog.error_message && (
                <div>
                  <div className="text-[11px] font-bold text-rose-700 mb-1">Error Message:</div>
                  <div className="adm-notice adm-notice--danger font-mono text-[11px] whitespace-pre-wrap">
                    {selectedLog.error_message}
                  </div>
                </div>
              )}

              {/* Request Payload */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-[#52525b]">Request Payload (Sanitized):</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(JSON.stringify(selectedLog.request_payload, null, 2), "req")
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-500 hover:text-zinc-800 cursor-pointer"
                  >
                    {copiedSection === "req" ? (
                      <>
                        <Check className="w-3 h-3 text-zinc-900" />
                        <span className="text-zinc-900">Disalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="adm-codeblock adm-codeblock--dark max-h-48 overflow-auto">
                  {selectedLog.request_payload
                    ? JSON.stringify(selectedLog.request_payload, null, 2)
                    : "// Tidak ada request body"}
                </pre>
              </div>

              {/* Response Payload */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-[#52525b]">Response Payload:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(JSON.stringify(selectedLog.response_payload, null, 2), "res")
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-500 hover:text-zinc-800 cursor-pointer"
                  >
                    {copiedSection === "res" ? (
                      <>
                        <Check className="w-3 h-3 text-zinc-900" />
                        <span className="text-zinc-900">Disalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="adm-codeblock adm-codeblock--dark max-h-48 overflow-auto">
                  {selectedLog.response_payload
                    ? JSON.stringify(selectedLog.response_payload, null, 2)
                    : "// Tidak ada response body"}
                </pre>
              </div>
            </div>

            <div className="adm-modal-foot">
              <span className="text-[11px] text-zinc-400 font-mono">
                Log ID: {selectedLog._id}
              </span>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="adm-btn adm-btn--ghost"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

