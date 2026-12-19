"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Server,
  Activity,
  Zap,
  Globe,
  Radio,
  RefreshCw,
  Search,
  CheckCircle2,
  Copy,
  Check,
  Loader2,
  Users,
  Eye,
} from "lucide-react";
import TablePagination from "@/app/admin/components/table-pagination";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch } from "@/lib/client-cache";
import ServerDetailModal, { ServerData } from "./server-detail-modal";

export default function AdminServerMonitoringPage() {
  const { toast } = useToast();

  const {
    data,
    setData,
    isLoading,
    isRefreshing,
    refresh: fetchServers,
  } = useCachedFetch<{
    active: {
      group: string;
      server: string;
      regionName: string;
      flag: string;
      maskedUri: string;
    };
    stats: {
      totalRegions: number;
      totalServers: number;
      onlineCount: number;
      standbyCount: number;
      maintenanceCount: number;
      avgLatency: number;
      totalThroughput: number;
      totalBandwidth: number;
      totalAssignedUsers: number;
    };
    regions: Array<{
      code: string;
      name: string;
      flag: string;
      serversCount: number;
    }>;
    servers: ServerData[];
  }>("/api/admin/server", { ttlMs: 10_000 });

  // Filters & Pagination State
  const [selectedRegion, setSelectedRegion] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Detail Modal State
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    server: ServerData | null;
  }>({
    isOpen: false,
    server: null,
  });

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedRegion, selectedStatus, searchQuery, pageSize]);

  // Auto-refresh interval (every 10s if toggled)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchServers();
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchServers]);

  // Ping single server
  const handleQuickPing = async (e: React.MouseEvent, serverId: string) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/admin/server", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping", serverId }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        toast.success("Ping Responsif", `${serverId}: ${json.data.latencyMs} ms (${json.data.jitter} jitter)`);
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            servers: prev.servers.map((s) =>
              s.id === serverId ? { ...s, latencyMs: json.data.latencyMs } : s
            ),
          };
        });
      }
    } catch {
      toast.error("Ping Gagal", `Server ${serverId} tidak merespon.`);
    }
  };

  // Copy URI
  const handleCopyUri = (e: React.MouseEvent, uri: string | null, id: string) => {
    e.stopPropagation();
    if (uri) {
      navigator.clipboard.writeText(uri);
      setCopiedId(id);
      toast.success("Tersalin", `Koneksi URI ${id} telah disalin.`);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Filtered servers calculation
  const filteredServers = useMemo(() => {
    if (!data?.servers) return [];
    return data.servers.filter((s) => {
      // Region filter
      if (selectedRegion !== "ALL" && s.group !== selectedRegion) return false;
      // Status filter
      if (selectedStatus !== "ALL" && s.status !== selectedStatus) return false;
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesId = s.id.toLowerCase().includes(query);
        const matchesRegion = s.regionName.toLowerCase().includes(query);
        const matchesHost = s.host.toLowerCase().includes(query);
        if (!matchesId && !matchesRegion && !matchesHost) return false;
      }
      return true;
    });
  }, [data?.servers, selectedRegion, selectedStatus, searchQuery]);

  // Paginated servers
  const totalPages = pageSize === 0 ? 1 : Math.ceil(filteredServers.length / pageSize);
  const paginatedServers = useMemo(() => {
    if (pageSize === 0) return filteredServers;
    const start = (currentPage - 1) * pageSize;
    return filteredServers.slice(start, start + pageSize);
  }, [filteredServers, currentPage, pageSize]);

  return (
    <div className="space-y-5">
      {/* Overview Stat KPI Cards */}
      <div className="adm-figures">
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Total Database Node</p>
            <span className="adm-figure__icon"><Server /></span>
          </div>
          <div className="adm-figure__value">{data?.stats.totalServers ?? 0}</div>
          <div className="adm-figure__meta">
            {data?.stats.totalRegions ?? 0} Wilayah Global MongoDB
          </div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Kesehatan Klaster</p>
            <span className="adm-figure__icon"><CheckCircle2 /></span>
          </div>
          <div className="adm-figure__value text-emerald-700">
            {data?.stats.onlineCount ?? 0} Online
          </div>
          <div className="adm-figure__meta">100% Aktif Paralel Multi-Region</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Rata-rata Latensi</p>
            <span className="adm-figure__icon"><Activity /></span>
          </div>
          <div className="adm-figure__value">
            {data?.stats.avgLatency ?? 0}
            <span className="ml-1 text-xs font-semibold text-zinc-500">ms</span>
          </div>
          <div className="adm-figure__meta">Klaster Responsif &bull; Jitter Rendah</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Throughput Trafik</p>
            <span className="adm-figure__icon"><Zap /></span>
          </div>
          <div className="adm-figure__value">
            {data?.stats.totalThroughput ? data.stats.totalThroughput.toLocaleString("id-ID") : "0"}
          </div>
          <div className="adm-figure__meta">
            {data?.stats.totalAssignedUsers ?? 0} Pengguna dialokasikan
          </div>
        </div>
      </div>

      {/* Unified Table Section Card */}
      <section className="adm-tablecard" aria-label="Daftar Node Server">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Server &amp; Node Database</h2>
            <span className="adm-tablecard__count">{filteredServers.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`adm-btn adm-btn--sm ${autoRefresh ? "adm-btn--primary" : ""}`}
              title="Pembaruan data otomatis setiap 10 detik"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-zinc-400"
                }`}
              />
              <span>Auto: {autoRefresh ? "ON" : "OFF"}</span>
            </button>
            <button
              type="button"
              onClick={() => fetchServers()}
              disabled={isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Segarkan data sekarang"
              aria-label="Segarkan data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter status server">
            {[
              { key: "ALL", label: "Semua", count: data?.servers.length ?? 0 },
              { key: "online", label: "Online", count: data?.stats.onlineCount ?? 0 },
              { key: "standby", label: "Standby", count: data?.stats.standbyCount ?? 0 },
              { key: "maintenance", label: "Maintenance", count: data?.stats.maintenanceCount ?? 0 },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selectedStatus === tab.key}
                onClick={() => setSelectedStatus(tab.key)}
                className={`adm-tab ${selectedStatus === tab.key ? "is-active" : ""}`}
              >
                <span>{tab.label}</span>
                <span className="adm-tab__count">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="adm-select-sm"
              aria-label="Filter wilayah"
            >
              <option value="ALL">Semua Wilayah ({data?.stats.totalServers ?? 0})</option>
              {data?.regions.map((reg) => (
                <option key={reg.code} value={reg.code}>
                  {reg.flag} {reg.name} ({reg.serversCount} Node)
                </option>
              ))}
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ID server (SG_1), cluster host, region..."
                aria-label="Cari server"
              />
            </div>
          </div>
        </div>

        {/* Table Body / Loading / Empty */}
        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <b>Menghubungkan ke Node Database Server...</b>
              <p>Mengambil status latensi, trafik, dan alokasi realtime.</p>
            </div>
          ) : filteredServers.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <Server />
              </span>
              <b>Tidak ada server yang cocok</b>
              <p>Coba sesuaikan pencarian atau filter wilayah di atas.</p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th className="text-center w-10">#</th>
                  <th>Node Server</th>
                  <th>Wilayah &amp; Host Cluster</th>
                  <th>Status</th>
                  <th>Alokasi User</th>
                  <th>Latensi</th>
                  <th>Throughput</th>
                  <th>Beban CPU / RAM</th>
                  <th>Koneksi</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedServers.map((server, idx) => {
                  const globalIndex = pageSize === 0 ? idx + 1 : (currentPage - 1) * pageSize + idx + 1;
                  return (
                    <tr
                      key={server.id}
                      onClick={() => setDetailModal({ isOpen: true, server })}
                    >
                      {/* # */}
                      <td className="text-center font-mono text-[11px] text-zinc-400">
                        {globalIndex}
                      </td>

                      {/* Node Server */}
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl shrink-0" role="img" aria-label={server.regionName}>
                            {server.flag}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-zinc-900">
                                {server.id}
                              </span>
                              {server.isActive && (
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                                  AKTIF
                                </span>
                              )}
                            </div>
                            <span className="block text-[10px] text-zinc-400">
                              Node #{server.serverIndex}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Wilayah & Host */}
                      <td>
                        <div className="text-xs font-semibold text-zinc-800">{server.regionName}</div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            className="max-w-[180px] truncate font-mono text-[11px] text-zinc-500 sm:max-w-[220px]"
                            title={server.host}
                          >
                            {server.host}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyUri(e, server.uri, server.id)}
                            title="Salin URI Koneksi"
                            className="adm-iconbtn"
                            aria-label={`Salin URI koneksi ${server.id}`}
                          >
                            {copiedId === server.id ? <Check /> : <Copy />}
                          </button>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="whitespace-nowrap">
                        {server.status === "online" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            ONLINE
                          </span>
                        ) : server.status === "standby" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            STANDBY
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e4e7] bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                            MAINTENANCE
                          </span>
                        )}
                      </td>

                      {/* Alokasi User */}
                      <td className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                          <Users className="w-3 h-3 text-zinc-900" />
                          <span>{server.assignedUsers?.toLocaleString("id-ID") ?? 0} User</span>
                        </span>
                      </td>

                      {/* Latensi */}
                      <td className="whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                            server.latencyMs < 50
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : server.latencyMs < 120
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {server.latencyMs} ms
                        </span>
                      </td>

                      {/* Throughput */}
                      <td className="whitespace-nowrap">
                        <div className="text-xs font-semibold text-zinc-800">
                          {server.qps.toLocaleString("id-ID")} QPS
                        </div>
                        <div className="font-mono text-[10px] text-zinc-400">
                          {server.bandwidthMbps} MB/s
                        </div>
                      </td>

                      {/* Resource CPU & RAM */}
                      <td className="min-w-[140px]">
                        <div className="space-y-1.5">
                          <div>
                            <div className="mb-0.5 flex justify-between text-[10px] font-semibold">
                              <span className="text-zinc-400">CPU</span>
                              <span className="text-zinc-700">{server.cpuPercent}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  server.cpuPercent > 70 ? "bg-amber-500" : "bg-zinc-900"
                                }`}
                                style={{ width: `${Math.min(100, server.cpuPercent)}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="mb-0.5 flex justify-between text-[10px] font-semibold">
                              <span className="text-zinc-400">RAM</span>
                              <span className="text-zinc-700">{server.memoryPercent}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                              <div
                                className="h-full rounded-full bg-zinc-500 transition-all duration-300"
                                style={{ width: `${Math.min(100, server.memoryPercent)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Connection Pool */}
                      <td className="whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-zinc-800">
                          {server.activeConnections} <span className="font-normal text-zinc-400">/ 100</span>
                        </div>
                        <div className="text-[10px] text-zinc-400">{server.iops} IOPS</div>
                      </td>

                      {/* Aksi */}
                      <td className="whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => handleQuickPing(e, server.id)}
                            title="Uji responsif ping server ini"
                            aria-label={`Ping server ${server.id}`}
                            className="adm-iconbtn"
                          >
                            <Radio />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailModal({ isOpen: true, server })}
                            title="Lihat detail lengkap server"
                            aria-label={`Lihat detail server ${server.id}`}
                            className="adm-iconbtn"
                          >
                            <Eye />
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
          currentPage={currentPage}
          totalPages={Math.max(1, totalPages)}
          totalItems={filteredServers.length}
          itemsPerPage={pageSize || filteredServers.length || 1}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(limit) => {
            setPageSize(limit);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </section>

      {/* Detail Modal Component */}
      <ServerDetailModal
        isOpen={detailModal.isOpen}
        onClose={() => setDetailModal({ isOpen: false, server: null })}
        server={detailModal.server}
      />
    </div>
  );
}
