"use client";

import React, { useState } from "react";
import {
  Server,
  Activity,
  Cpu,
  HardDrive,
  Network,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Radio,
  Zap,
  RefreshCw,
  X,
  Database,
  ArrowUpRight,
  Gauge,
  Users,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";

export interface ServerData {
  id: string;
  group: string;
  serverIndex: number;
  regionName: string;
  flag: string;
  uri: string | null;
  maskedUri: string;
  host: string;
  isConfigured: boolean;
  isActive: boolean;
  assignedUsers?: number;
  clusterMode?: string;
  status: "online" | "standby" | "maintenance";
  latencyMs: number;
  qps: number;
  bandwidthMbps: number;
  cpuPercent: number;
  memoryPercent: number;
  diskPercent: number;
  activeConnections: number;
  maxConnections: number;
  iops: number;
  uptime: string;
  uptimeDays: number;
  replicaRole: string;
  replicationLagMs: number;
  database: {
    engine: string;
    replicaRole: string;
    replicationLagMs: number;
    wireProtocol: string;
    readPreference: string;
  };
}

interface ServerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  server: ServerData | null;
}

export default function ServerDetailModal({
  isOpen,
  onClose,
  server,
}: ServerDetailModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isPinging, setIsPinging] = useState(false);
  const [liveLatency, setLiveLatency] = useState<number | null>(null);
  const [pingResult, setPingResult] = useState<{
    isRealPing?: boolean;
    resolvedShard?: string | null;
    pingType?: string;
  } | null>(null);

  if (!isOpen || !server) return null;

  const currentLatency = liveLatency !== null ? liveLatency : server.latencyMs;

  const handleCopyUri = () => {
    if (server.uri) {
      navigator.clipboard.writeText(server.uri);
      setCopied(true);
      toast.success("Tersalin", `Koneksi URI untuk server ${server.id} telah disalin.`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePingTest = async () => {
    setIsPinging(true);
    try {
      const res = await fetch("/api/admin/server", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping", serverId: server.id }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setLiveLatency(json.data.latencyMs);
        setPingResult({
          isRealPing: json.data.isRealPing,
          resolvedShard: json.data.resolvedShard,
          pingType: json.data.pingType,
        });
        if (json.data.isRealPing) {
          toast.success("Live Ping Sukses", `Koneksi TCP asli ke ${json.data.resolvedShard}: ${json.data.latencyMs} ms`);
        } else {
          toast.success("Ping Selesai", `${server.id} merespon dalam ${json.data.latencyMs} ms`);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Gagal Melakukan Ping", "Koneksi ke node server timeout.");
    } finally {
      setIsPinging(false);
    }
  };



  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label={`Detail server ${server.id}`}>
      <div className="adm-modal-panel" style={{ maxWidth: 940, maxHeight: "92vh", overflowY: "auto", padding: 24 }}>
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#e4e4e7]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="adm-figure__icon" style={{ width: 44, height: 44, fontSize: 20 }}>
              <span>{server.flag}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-[#09090b] tracking-tight">
                  Server Node: {server.id}
                </h2>
                <span className="adm-pill is-success">NODE AKTIF</span>
                <span className="adm-pill is-muted">
                  <Users className="w-3 h-3" />
                  {server.assignedUsers ?? 0} pengguna
                </span>
                <span className={`adm-pill ${server.status === "online" ? "is-success" : server.status === "standby" ? "is-wait" : "is-muted"}`}>
                  {server.status.toUpperCase()}
                </span>
              </div>
              <p className="adm-pagehead__sub">
                Wilayah Cluster: <strong className="text-[#09090b]">{server.regionName}</strong> • Host:{" "}
                <code className="font-mono text-xs text-[#52525b]">{server.host}</code>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="adm-btn adm-btn--sm adm-btn--icon adm-btn--ghost" aria-label="Tutup detail server">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="adm-notice adm-notice--info flex-col">
            <div className="flex items-center justify-between w-full text-[#71717a] text-xs">
              <span>Latency (RTT)</span>
              <Activity className="w-4 h-4" />
            </div>
            <span className="block text-2xl font-bold tracking-tight text-[#09090b] tabular-nums">
              {currentLatency}<span className="text-xs font-semibold text-[#71717a]"> ms</span>
            </span>
            <span className="text-[11px] text-emerald-700 font-medium">
              {currentLatency < 50 ? "Sangat Cepat" : currentLatency < 120 ? "Normal" : "Jarak Jauh"}
            </span>
            {pingResult?.isRealPing && (
              <span className="text-[10px] font-mono text-emerald-700 truncate" title={pingResult.resolvedShard || ""}>
                Live Shard: {pingResult.resolvedShard}
              </span>
            )}
          </div>

          <div className="adm-notice adm-notice--info flex-col">
            <div className="flex items-center justify-between w-full text-[#71717a] text-xs">
              <span>Query Throughput</span>
              <Zap className="w-4 h-4" />
            </div>
            <span className="block text-2xl font-bold tracking-tight text-[#09090b] tabular-nums">
              {server.qps.toLocaleString("id-ID")}<span className="text-xs font-semibold text-[#71717a]"> QPS</span>
            </span>
            <span className="text-[11px] text-[#71717a]">Trafik permintaan / detik</span>
          </div>

          <div className="adm-notice adm-notice--info flex-col">
            <div className="flex items-center justify-between w-full text-[#71717a] text-xs">
              <span>Bandwidth I/O</span>
              <Network className="w-4 h-4" />
            </div>
            <span className="block text-2xl font-bold tracking-tight text-[#09090b] tabular-nums">
              {server.bandwidthMbps}<span className="text-xs font-semibold text-[#71717a]"> MB/s</span>
            </span>
            <span className="text-[11px] text-[#71717a]">In/Out data stream</span>
          </div>

          <div className="adm-notice adm-notice--info flex-col">
            <div className="flex items-center justify-between w-full text-[#71717a] text-xs">
              <span>SLA Uptime</span>
              <Clock className="w-4 h-4" />
            </div>
            <span className="block text-2xl font-bold tracking-tight text-[#09090b] tabular-nums">{server.uptime}</span>
            <span className="text-[11px] text-[#71717a]">Aktif {server.uptimeDays} hari berturut-turut</span>
          </div>
        </div>

        <section className="adm-panel">
          <div className="adm-panel__head">
            <h2><Cpu /><span>Alokasi &amp; Utilisasi Hardware Server</span></h2>
          </div>
          <div className="adm-panel__body">
            <div className="grid sm:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#52525b]">CPU Compute Load</span>
                  <span className={server.cpuPercent > 75 ? "text-amber-700" : "text-emerald-700"}>{server.cpuPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#f4f4f5] overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${server.cpuPercent > 75 ? "bg-amber-500" : "bg-[#09090b]"}`} style={{ width: `${server.cpuPercent}%` }} />
                </div>
                <p className="text-[11px] text-[#71717a]">4 vCPU Cores • Peak 2.8 GHz</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#52525b]">Memory (RAM)</span>
                  <span className={server.memoryPercent > 80 ? "text-amber-700" : "text-emerald-700"}>{server.memoryPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#f4f4f5] overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${server.memoryPercent > 80 ? "bg-amber-500" : "bg-[#09090b]"}`} style={{ width: `${server.memoryPercent}%` }} />
                </div>
                <p className="text-[11px] text-[#71717a]">{((server.memoryPercent * 16) / 100).toFixed(1)} GB / 16 GB terpakai</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#52525b]">NVMe SSD Storage</span>
                  <span className="text-emerald-700">{server.diskPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#f4f4f5] overflow-hidden">
                  <div className="h-full rounded-full bg-[#09090b] transition-all duration-500" style={{ width: `${server.diskPercent}%` }} />
                </div>
                <p className="text-[11px] text-[#71717a]">{((server.diskPercent * 250) / 100).toFixed(0)} GB / 250 GB digunakan</p>
              </div>
            </div>
          </div>
        </section>

        <div className="adm-grid-2">
          <div className="adm-panel">
            <div className="adm-panel__head">
              <h2><Database /><span>Spesifikasi Database Engine</span></h2>
            </div>
            <div className="adm-panel__body">
              <div className="adm-dl">
                <div className="adm-dl__row"><span className="adm-dl__key">Engine Type</span><span className="adm-dl__val">{server.database.engine}</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">Cluster Role</span><span className="adm-dl__val text-emerald-700">{server.database.replicaRole}</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">Replication Lag</span><span className="adm-dl__val is-mono text-emerald-700">{server.database.replicationLagMs} ms</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">Read Preference</span><span className="adm-dl__val is-mono">{server.database.readPreference}</span></div>
              </div>
            </div>
          </div>

          <div className="adm-panel">
            <div className="adm-panel__head">
              <h2><ShieldCheck /><span>Protokol &amp; Keamanan Koneksi</span></h2>
            </div>
            <div className="adm-panel__body">
              <div className="adm-dl">
                <div className="adm-dl__row"><span className="adm-dl__key">Wire Encryption</span><span className="adm-dl__val">{server.database.wireProtocol}</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">Active Connection Pool</span><span className="adm-dl__val">{server.activeConnections} / {server.maxConnections}</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">Disk I/O Speed</span><span className="adm-dl__val is-mono">{server.iops} IOPS</span></div>
                <div className="adm-dl__row"><span className="adm-dl__key">SSL Certificate</span><span className="adm-dl__val text-emerald-700">Valid • TLS 1.3 Active</span></div>
              </div>
            </div>
          </div>
        </div>

        <div className="adm-codeblock adm-codeblock--dark space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#a1a1aa] font-semibold flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5" />
              <span>Connection URI (Masked)</span>
            </span>
            <button type="button" onClick={handleCopyUri} className="adm-btn adm-btn--xsm" style={{ background: "#27272a", borderColor: "#3f3f46", color: "#fafafa" }}>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Tersalin" : "Salin URI"}</span>
            </button>
          </div>
          <div className="font-mono text-[11px] text-[#d4d4d8] break-all select-all">{server.maskedUri}</div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3 border-t border-[#e4e4e7]">
          <button type="button" onClick={handlePingTest} disabled={isPinging} className="adm-btn">
            <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? "animate-spin" : ""}`} />
            <span>{isPinging ? "Menguji Latensi..." : "Uji Ping Realtime"}</span>
          </button>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span className="adm-pill is-success">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Node Aktif dalam Auto-Rolling Pool</span>
            </span>
            <button type="button" onClick={onClose} className="adm-btn adm-btn--ghost">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  );
}
