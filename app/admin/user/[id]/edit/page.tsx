"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Globe,
  Calendar,
  Clock,
  Shield,
  Key,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function EditUserPage() {
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const id = params?.id as string;

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState("Member");
  const [balance, setBalance] = useState("0");
  const [apiKey, setApiKey] = useState("");
  const [serverArea, setServerArea] = useState("SG");
  const [uuid, setUuid] = useState("");
  const [createAt, setCreateAt] = useState("");
  const [updateAt, setUpdateAt] = useState("");

  const [regions, setRegions] = useState<Array<{ code: string; name: string; flag: string }>>([
    { code: "SG", name: "Singapore", flag: "🇸🇬" },
    { code: "DC", name: "Washington DC, USA", flag: "🇺🇸" },
    { code: "BOMB", name: "Mumbai, India", flag: "🇮🇳" },
    { code: "SYD", name: "Sydney, Australia", flag: "🇦🇺" },
    { code: "SF", name: "San Francisco, USA", flag: "🇺🇸" },
    { code: "PDX", name: "Portland, USA", flag: "🇺🇸" },
  ]);

  const [copiedUuid, setCopiedUuid] = useState(false);
  const [copiedApiKey, setCopiedApiKey] = useState(false);
  const [isRegeneratingKey, setIsRegeneratingKey] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/admin/user/${id}`);
        const json = await res.json();
        if (json.success && json.data) {
          setUsername(json.data.username || "");
          setEmail(json.data.email || "");
          setLevel(json.data.level || "Member");
          setBalance(String(json.data.balance ?? 0));
          setApiKey(json.data.api_key || "");
          setServerArea(json.data.server_area || "SG");
          setUuid(json.data.uuid || "");
          setCreateAt(json.data.create_at || "");
          setUpdateAt(json.data.update_at || "");
          if (json.regions && json.regions.length > 0) {
            setRegions(json.regions);
          }
        } else {
          setError(json.message || "Pengguna tidak ditemukan");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal memuat pengguna.");
      } finally {
        setIsLoading(false);
      }
    }
    if (id) loadData();
  }, [id]);

  const copyToClipboard = (text: string, type: "uuid" | "api") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    if (type === "uuid") {
      setCopiedUuid(true);
      setTimeout(() => setCopiedUuid(false), 2000);
    } else {
      setCopiedApiKey(true);
      setTimeout(() => setCopiedApiKey(false), 2000);
    }
    toast.success("Berhasil Disalin", "Teks telah disalin ke papan klip.");
  };

  const handleRegenerateKey = async () => {
    if (!confirm("Apakah Anda yakin ingin memperbarui API Key pengguna ini? API Key lama tidak akan bisa digunakan lagi.")) {
      return;
    }
    setIsRegeneratingKey(true);
    try {
      const res = await fetch(`/api/admin/user/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate_api_key: true }),
      });
      const json = await res.json();
      if (json.success && json.data?.api_key) {
        setApiKey(json.data.api_key);
        toast.success("API Key Diperbarui", "Kunci API baru berhasil dibuat.");
      } else {
        toast.error("Gagal", json.message || "Gagal memperbarui API Key");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error", "Gagal memperbarui API Key.");
    } finally {
      setIsRegeneratingKey(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const payload: any = {
        username,
        email,
        level,
        balance: Number(balance) || 0,
        server_area: serverArea,
      };
      if (password && password.trim().length > 0) {
        if (password.length < 15 || new TextEncoder().encode(password).length > 72) {
          setError("Password baru minimal 15 karakter dan maksimal 72 byte UTF-8");
          setIsSaving(false);
          return;
        }
        payload.password = password;
      }

      const res = await fetch(`/api/admin/user/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal memperbarui pengguna";
        setError(errorMsg);
        toast.error("Gagal Memperbarui Pengguna", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/user");
      toast.setFlash(
        "Pengguna Berhasil Diperbarui",
        `Perubahan data pengguna "${username.trim()}" berhasil disimpan.`
      );
      router.push("/admin/user");
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan.");
      toast.error("Kesalahan Jaringan", "Tidak dapat terhubung ke server.");
      setIsSaving(false);
    }
  };

  return (
    <div className="adm-formpage">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/user" className="adm-backbtn" aria-label="Kembali ke pengguna">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/user">Pengguna</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="adm-pagehead__title">Edit Pengguna #{id}</h1>
              {uuid && (
                <button
                  type="button"
                  onClick={() => copyToClipboard(uuid, "uuid")}
                  className="adm-tag cursor-pointer hover:bg-zinc-200 transition-colors"
                  title="Salin UUID"
                >
                  <span className="font-mono">UUID: {uuid.substring(0, 8)}...</span>
                  {copiedUuid ? (
                    <Check className="w-3 h-3 text-zinc-900" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
            <p className="adm-pagehead__sub">Kelola profil, hak akses, saldo, dan API key pengguna.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="adm-notice adm-notice--danger">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="adm-formcard"><div className="adm-loading"><Loader2 className="w-6 h-6 animate-spin" /><p>Memuat data pengguna...</p></div></div>
      ) : (
        <div className="adm-formcard">
          <form onSubmit={handleSubmit} className="adm-formcard__body">
            {/* UUID Full Banner */}
            {uuid && (
              <div className="adm-notice adm-notice--info adm-notice--split">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    UUID Akun
                  </span>
                  <span className="font-mono text-xs font-bold text-zinc-800 break-all">
                    {uuid}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(uuid, "uuid")}
                  className="adm-btn adm-btn--sm self-start"
                >
                  {copiedUuid ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-zinc-900" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin UUID</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Username & Email */}
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="adm-input"
                />
              </div>

              <div>
                <label className="adm-label">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="adm-input"
                />
              </div>
            </div>

            {/* Password & Level */}
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Password Baru (Opsional)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak ingin diubah"
                  minLength={15}
                  maxLength={72}
                  className="adm-input"
                />
              </div>

              <div>
                <label className="adm-label">
                  Level Hak Akses
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="adm-select"
                >
                  <option value="Member">Member</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            </div>

            {/* Wilayah Server & Saldo */}
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Wilayah Server (server_area)
                </label>
                <div className="relative">
                  <select
                    value={serverArea}
                    onChange={(e) => setServerArea(e.target.value)}
                    className="adm-select"
                  >
                    {regions.map((reg) => (
                      <option key={reg.code} value={reg.code}>
                        {reg.flag} {reg.name} ({reg.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="adm-label">
                  Saldo Deposit ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="adm-input is-mono"
                />
              </div>
            </div>

            {/* API Key Management */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="adm-label">
                  API Key
                </label>
                <button
                  type="button"
                  onClick={handleRegenerateKey}
                  disabled={isRegeneratingKey}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-900 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isRegeneratingKey ? "animate-spin" : ""}`} />
                  <span>Regenerate API Key</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  disabled
                  value={apiKey || "-"}
                  className="adm-input is-mono is-disabled"
                />
                {apiKey && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(apiKey, "api")}
                    className="adm-btn adm-btn--icon"
                    title="Salin API Key"
                  >
                    {copiedApiKey ? (
                      <Check className="w-4 h-4 text-zinc-900" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Timestamps Info */}
            {(createAt || updateAt) && (
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-500">
                {createAt && (
                  <div className="adm-subcard flex-row items-center gap-2 p-3">
                    <Calendar className="w-4 h-4 text-zinc-400" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-zinc-400">Terdaftar Pada</div>
                      <div className="font-medium text-zinc-700">
                        {new Date(createAt).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </div>
                    </div>
                  </div>
                )}
                {updateAt && (
                  <div className="adm-subcard flex-row items-center gap-2 p-3">
                    <Clock className="w-4 h-4 text-zinc-400" />
                    <div>
                      <div className="text-[10px] uppercase font-bold text-zinc-400">Terakhir Diperbarui</div>
                      <div className="font-medium text-zinc-700">
                        {new Date(updateAt).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="adm-formcard__foot">
              <Link
                href="/admin/user"
                className="adm-btn adm-btn--ghost"
              >
                Kembali
              </Link>
              <button
                type="submit"
                disabled={isSaving}
                className="adm-btn adm-btn--primary"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Update Data</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
