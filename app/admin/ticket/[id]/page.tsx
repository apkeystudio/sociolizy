"use client";

import React, { useState, useEffect, useRef, useCallback, use } from "react";
import Link from "next/link";
import {
  MessageSquare,
  ArrowLeft,
  Send,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Shield,
  Server,
  Sparkles,
} from "lucide-react";
import { getPusherClient } from "@/lib/pusher-client";
import { useToast } from "@/app/admin/components/toast-context";

interface TicketMessage {
  id: string;
  sender: "user" | "admin";
  sender_name: string;
  content: string;
  created_at: string;
}

interface AdminTicketDetail {
  ticket_id: string;
  user_uuid: string;
  username: string;
  email: string;
  server_area: string;
  subject: string;
  category: "general" | "billing" | "technical" | "order";
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  messages: TicketMessage[];
  created_at: string;
  updated_at: string;
}

export default function AdminTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: ticketId } = use(params);
  const { toast } = useToast();

  const [ticket, setTicket] = useState<AdminTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchTicket = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/ticket/${ticketId}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Tiket tidak ditemukan");
        throw new Error("Gagal mengambil data tiket");
      }
      const data = await res.json();
      setTicket(data.ticket);
    } catch (err: any) {
      setError(err.message || "Gagal memuat tiket");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages]);

  // Real-time Pusher
  useEffect(() => {
    if (!ticketId) return;

    try {
      const pusher = getPusherClient();
      const channel = pusher.subscribe(`private-ticket-${ticketId}`);

      channel.bind("new-message", (msg: TicketMessage) => {
        setTicket((prev) => {
          if (!prev) return prev;
          if (prev.messages.some((m) => m.id === msg.id)) return prev;
          return {
            ...prev,
            messages: [...prev.messages, msg],
            updated_at: new Date().toISOString(),
          };
        });
        scrollToBottom();
      });

      channel.bind("status-changed", (data: { status: AdminTicketDetail["status"] }) => {
        setTicket((prev) => {
          if (!prev) return prev;
          return { ...prev, status: data.status };
        });
      });

      return () => {
        channel.unbind_all();
        pusher.unsubscribe(`private-ticket-${ticketId}`);
      };
    } catch (err) {
      console.warn("Pusher admin detail subscribe error:", err);
    }
  }, [ticketId]);

  const handleStatusChange = async (newStatus: AdminTicketDetail["status"]) => {
    if (!ticket) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/ticket/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Gagal memperbarui status");

      setTicket((prev) => (prev ? { ...prev, status: newStatus } : prev));
      toast.success("Status Diperbarui", `Status tiket diubah menjadi ${newStatus}`);
    } catch (err: any) {
      toast.error("Gagal Update", err.message || "Terjadi kesalahan");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePriorityChange = async (newPriority: AdminTicketDetail["priority"]) => {
    if (!ticket) return;
    try {
      const res = await fetch(`/api/admin/ticket/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority: newPriority }),
      });

      if (!res.ok) throw new Error("Gagal memperbarui prioritas");

      setTicket((prev) => (prev ? { ...prev, priority: newPriority } : prev));
      toast.success("Prioritas Diperbarui", `Prioritas tiket diubah menjadi ${newPriority}`);
    } catch (err: any) {
      toast.error("Gagal Update", err.message || "Terjadi kesalahan");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/admin/ticket/${ticketId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal mengirim balasan");
      }

      setReplyContent("");
      toast.success("Balasan Terkirim", "Pesan telah diteruskan realtime ke member.");
    } catch (err: any) {
      toast.error("Gagal Kirim", err.message || "Terjadi kesalahan");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="adm-formcard">
        <div className="adm-loading">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <p>Memuat detail tiket...</p>
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="adm-formcard">
        <div className="adm-tablecard__state">
          <span className="adm-tablecard__state-icon" style={{ background: "#fff1f2", color: "#e11d48" }}>
            <AlertCircle />
          </span>
          <b>{error || "Tiket tidak ditemukan"}</b>
          <Link href="/admin/ticket" className="adm-btn adm-btn--primary mt-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Tiket</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-detail">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/ticket" className="adm-backbtn" aria-label="Kembali ke daftar tiket">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/ticket">Tiket</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current font-mono">{ticket.ticket_id}</span>
            </div>
            <h1 className="adm-pagehead__title">{ticket.subject}</h1>
            <p className="adm-pagehead__sub">
              Dibuat {new Date(ticket.created_at).toLocaleString("id-ID")} • @{ticket.username}
            </p>
          </div>
        </div>
        <div className="adm-pagehead__actions">
          <button type="button" onClick={fetchTicket} className="adm-btn adm-btn--sm adm-btn--icon" title="Refresh Pesan" aria-label="Refresh Pesan">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="adm-detailgrid adm-detailgrid--main">
        <section className="adm-panel">
          <div className="adm-panel__head">
            <h2><MessageSquare /><span>Percakapan Tiket</span></h2>
            <span className="adm-tag">{ticket.messages.length} pesan</span>
          </div>
          <div className="adm-panel__body">
            <div className="space-y-4 overflow-y-auto max-h-[500px] pr-2 mb-4">
              {ticket.messages.map((m) => {
                const isAdmin = m.sender === "admin";
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 max-w-[90%] sm:max-w-[78%] ${isAdmin ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold ${
                        isAdmin ? "bg-[#09090b] text-white" : "bg-[#f4f4f5] text-[#52525b]"
                      }`}
                    >
                      {isAdmin ? <Shield className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className={`flex items-center gap-2 text-[10px] text-[#71717a] ${isAdmin ? "justify-end" : "justify-start"}`}>
                        <span className="font-semibold text-[#52525b]">{isAdmin ? "Admin (Support)" : `@${ticket.username}`}</span>
                        <span>•</span>
                        <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <div
                        className={`p-3 rounded-xl text-xs leading-relaxed whitespace-pre-wrap break-words ${
                          isAdmin
                            ? "bg-[#09090b] text-white rounded-tr-sm"
                            : "bg-[#f4f4f5] text-[#27272a] border border-[#e4e4e7] rounded-tl-sm"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendReply} className="pt-4 border-t border-[#f0f0f2] space-y-2">
              <div className="relative">
                <textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply(e);
                    }
                  }}
                  rows={3}
                  placeholder="Tulis balasan untuk member... (Tekan Enter untuk mengirim)"
                  className="adm-textarea pr-24"
                />
                <button
                  type="submit"
                  disabled={sending || !replyContent.trim()}
                  className="adm-btn adm-btn--sm adm-btn--primary absolute right-3 bottom-3"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? "Mengirim..." : "Kirim"}</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#71717a]">
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Kanal Pusher Aktif (Realtime)
                </span>
                <span>Shift + Enter untuk baris baru</span>
              </div>
            </form>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="adm-panel">
            <div className="adm-panel__head">
              <h2><Clock /><span>Kontrol Tiket</span></h2>
            </div>
            <div className="adm-panel__body">
              <div className="flex flex-col gap-3">
                <div>
                  <label className="adm-label">Ubah Status</label>
                  <select
                    value={ticket.status}
                    disabled={updatingStatus}
                    onChange={(e) => handleStatusChange(e.target.value as any)}
                    className="adm-select"
                  >
                    <option value="open">Open (Menunggu)</option>
                    <option value="in_progress">In Progress (Diproses)</option>
                    <option value="resolved">Resolved (Selesai)</option>
                    <option value="closed">Closed (Ditutup)</option>
                  </select>
                </div>
                <div>
                  <label className="adm-label">Prioritas</label>
                  <select
                    value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as any)}
                    className="adm-select"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="adm-panel">
            <div className="adm-panel__head">
              <h2><User /><span>Informasi Member</span></h2>
            </div>
            <div className="adm-panel__body">
              <div className="adm-dl">
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Member</span>
                  <span className="adm-dl__val">
                    <span className="block">@{ticket.username}</span>
                    <span className="adm-cell-sub font-normal">{ticket.email}</span>
                  </span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Kategori</span>
                  <span className="adm-dl__val capitalize">{ticket.category}</span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">Klaster Database</span>
                  <span className="adm-dl__val is-mono" style={{ color: "#047857" }}>{ticket.server_area}</span>
                </div>
                <div className="adm-dl__row">
                  <span className="adm-dl__key">User UUID</span>
                  <span className="adm-dl__val is-mono break-all">{ticket.user_uuid}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
