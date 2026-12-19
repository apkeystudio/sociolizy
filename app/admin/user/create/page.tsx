"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function CreateUserPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState("Member");
  const [balance, setBalance] = useState("0");
  const [serverArea, setServerArea] = useState("SG");
  const [regions, setRegions] = useState<Array<{ code: string; name: string; flag: string }>>([
    { code: "SG", name: "Singapore", flag: "🇸🇬" },
    { code: "DC", name: "Washington DC, USA", flag: "🇺🇸" },
    { code: "BOMB", name: "Mumbai, India", flag: "🇮🇳" },
    { code: "SYD", name: "Sydney, Australia", flag: "🇦🇺" },
    { code: "SF", name: "San Francisco, USA", flag: "🇺🇸" },
    { code: "PDX", name: "Portland, USA", flag: "🇺🇸" },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/admin/user")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.regions && json.regions.length > 0) {
          setRegions(json.regions);
        }
      })
      .catch((err) => console.warn("Could not load regions:", err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password.trim()) {
      setError("Username, email, dan password wajib diisi");
      return;
    }

    if (password.length < 15 || new TextEncoder().encode(password).length > 72) {
      setError("Password minimal 15 karakter dan maksimal 72 byte UTF-8");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password,
          level,
          balance: Number(balance) || 0,
          server_area: serverArea,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal menyimpan pengguna";
        setError(errorMsg);
        toast.error("Gagal Menambahkan Pengguna", errorMsg);
        setIsLoading(false);
        return;
      }

      clientCache.invalidate("/api/admin/user");
      toast.setFlash(
        "Pengguna Berhasil Ditambahkan",
        `Akun pengguna "${username.trim()}" telah berhasil didaftarkan.`
      );
      router.push("/admin/user");
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan.");
      toast.error("Kesalahan Jaringan", "Tidak dapat terhubung ke server.");
      setIsLoading(false);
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
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Tambah Pengguna</h1>
            <p className="adm-pagehead__sub">Buat akun member atau admin baru beserta wilayah servernya.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="adm-notice adm-notice--danger">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="adm-formcard">
        <form onSubmit={handleSubmit} className="adm-formcard__body">
          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Username <span className="adm-label__req">*</span>
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: reseller_jaya"
                className="adm-input"
              />
            </div>

            <div>
              <label className="adm-label">
                Email <span className="adm-label__req">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="adm-input"
              />
            </div>
          </div>

          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Password <span className="adm-label__req">*</span>
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 15 karakter"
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

          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Saldo Awal ($)
              </label>
              <input
                type="number"
                min={0}
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">
                Wilayah Server (server_area)
              </label>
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

          <div className="adm-formcard__foot">
            <Link
              href="/admin/user"
              className="adm-btn adm-btn--ghost"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="adm-btn adm-btn--primary"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Simpan Pengguna</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
