"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Search,
  Filter,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  User,
  Shield,
  FolderOpen,
  ArrowRight,
  Sparkles,
  Loader2,
} from "lucide-react";
import { getPusherClient } from "@/lib/pusher-client";
import { useToast } from "@/app/admin/components/toast-context";

interface AdminTicketItem {
  ticket_id: string;
  user_uuid: string;
  username: string;
  email: string;
  server_area: string;
  subject: string;
  category: "general" | "billing" | "technical" | "order";
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  messages: Array<{ id: string; sender: string; content: string; created_at: string }>;
  created_at: string;
  updated_at: string;
}

export default function AdminTicketListPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const fetchTickets = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (priorityFilter !== "all") params.set("priority", priorityFilter);
      if (searchTerm.trim()) params.set("search", searchTerm.trim());

      const res = await fetch(`/api/admin/ticket?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
      }
    } catch (err) {
      console.error("Failed to load admin tickets:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, priorityFilter, searchTerm]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Real-time Pusher listening
  useEffect(() => {
    try {
      const pusher = getPusherClient();
      const channel = pusher.subscribe("private-admin-tickets");

      channel.bind("new-ticket", (data: any) => {
        toast.info("Tiket Baru Masuk", `Tiket ${data.ticket_id} dibuat oleh @${data.username}: "${data.subject}"`);
        fetchTickets();
      });

      channel.bind("ticket-updated", (data: any) => {
        fetchTickets();
      });

      return () => {
        channel.unbind_all();
        pusher.unsubscribe("private-admin-tickets");
      };
    } catch (err) {
      console.warn("Pusher admin subscribe error:", err);
    }
  }, [fetchTickets, toast]);

  const counts = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    resolved: tickets.filter((t) => t.status === "resolved").length,
  };

  const getStatusBadge = (status: AdminTicketItem["status"]) => {
    switch (status) {
      case "open":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" /> Open
          </span>
        );
      case "in_progress":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-700 border border-[#e4e4e7]">
            <RefreshCw className="w-3 h-3 text-zinc-600 animate-spin" /> In Progress
          </span>
        );
      case "resolved":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-zinc-900" /> Resolved
          </span>
        );
      case "closed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-600 border border-[#e4e4e7]">
            Closed
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: AdminTicketItem["priority"]) => {
    switch (priority) {
      case "urgent":
        return (
          <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px] uppercase">
            Urgent
          </span>
        );
      case "high":
        return (
          <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 font-semibold text-[10px] uppercase">
            High
          </span>
        );
      case "normal":
        return (
          <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-medium text-[10px] capitalize">
            Normal
          </span>
        );
      case "low":
        return (
          <span className="px-2 py-0.5 rounded bg-zinc-50 text-zinc-400 font-medium text-[10px] capitalize">
            Low
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Overview Stat Cards */}
      <div className="adm-figures">
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Semua Tiket</p>
            <span className="adm-figure__icon"><MessageSquare /></span>
          </div>
          <div className="adm-figure__value">{counts.total}</div>
          <div className="adm-figure__meta">Total tiket bantuan</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Open</p>
            <span className="adm-figure__icon"><Clock /></span>
          </div>
          <div className="adm-figure__value">{counts.open}</div>
          <div className="adm-figure__meta">Menunggu respon admin</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">In Progress</p>
            <span className="adm-figure__icon"><RefreshCw /></span>
          </div>
          <div className="adm-figure__value">{counts.in_progress}</div>
          <div className="adm-figure__meta">Sedang ditangani</div>
        </div>
        <div className="adm-figure">
          <div className="adm-figure__head">
            <p className="adm-figure__label">Resolved</p>
            <span className="adm-figure__icon"><CheckCircle2 /></span>
          </div>
          <div className="adm-figure__value">{counts.resolved}</div>
          <div className="adm-figure__meta">Tiket selesai</div>
        </div>
      </div>

      {/* Ticket Table */}
      <section className="adm-tablecard" aria-label="Daftar Tiket Bantuan">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Kelola Tiket Bantuan</h2>
            <span className="adm-tablecard__count">{counts.total}</span>
          </div>

          <div className="adm-tablecard__tools">
            <button
              type="button"
              onClick={fetchTickets}
              disabled={loading}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter status tiket">
            {[
              { key: "all", label: "Semua", count: counts.total },
              { key: "open", label: "Open", count: counts.open },
              { key: "in_progress", label: "In Progress", count: counts.in_progress },
              { key: "resolved", label: "Resolved", count: counts.resolved },
              { key: "closed", label: "Closed", count: tickets.filter((t) => t.status === "closed").length },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`adm-tab ${statusFilter === tab.key ? "is-active" : ""}`}
              >
                <span>{tab.label}</span>
                <span className="adm-tab__count">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="adm-filterbar__tools">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="adm-select-sm"
              aria-label="Filter kategori"
            >
              <option value="all">Semua Kategori</option>
              <option value="general">General</option>
              <option value="order">Order</option>
              <option value="billing">Billing</option>
              <option value="technical">Technical</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="adm-select-sm"
              aria-label="Filter prioritas"
            >
              <option value="all">Semua Prioritas</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>

            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari ID tiket, username, subject..."
                aria-label="Cari tiket"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {loading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Memuat daftar tiket dari klaster MongoDB...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <FolderOpen />
              </span>
              <b>Tidak ada tiket ditemukan</b>
              <p>Tidak ada tiket bantuan yang sesuai dengan filter saat ini.</p>
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID Tiket</th>
                  <th>Pengguna</th>
                  <th>Subject &amp; Pesan Terakhir</th>
                  <th>Kategori</th>
                  <th>Prioritas</th>
                  <th>Status</th>
                  <th>Node Server</th>
                  <th>Update Terakhir</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.ticket_id}>
                    <td className="font-mono font-semibold text-emerald-700">{t.ticket_id}</td>
                    <td>
                      <div className="font-semibold text-zinc-900">@{t.username}</div>
                      <div className="max-w-[150px] truncate text-[11px] text-zinc-400">{t.email}</div>
                    </td>
                    <td>
                      <div className="max-w-xs truncate font-medium text-zinc-900">{t.subject}</div>
                      <div className="max-w-xs truncate text-[11px] text-zinc-400">
                        {t.messages && t.messages.length > 0
                          ? t.messages[t.messages.length - 1].content
                          : "Tidak ada pesan"}
                      </div>
                    </td>
                    <td>
                      <span className="inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-600">
                        {t.category}
                      </span>
                    </td>
                    <td>{getPriorityBadge(t.priority)}</td>
                    <td>{getStatusBadge(t.status)}</td>
                    <td>
                      <span className="inline-flex rounded-md border border-[#e4e4e7] bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600">
                        {t.server_area}
                      </span>
                    </td>
                    <td className="whitespace-nowrap font-mono text-[11px] text-zinc-500">
                      {new Date(t.updated_at).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/admin/ticket/${t.ticket_id}`}
                        className="adm-btn adm-btn--xsm"
                        title="Kelola tiket"
                      >
                        <span>Kelola</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
