"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function CreateProviderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [url, setUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [balance, setBalance] = useState("0");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apiKey.trim() || !url.trim()) {
      setError("Nama provider, URL Endpoint API, dan API Key wajib diisi");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          url,
          api_key: apiKey,
          balance: Number(balance || 0),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal menyimpan provider";
        setError(errorMsg);
        toast.error("Gagal Mendaftarkan Provider", errorMsg);
        setIsLoading(false);
        return;
      }

      clientCache.invalidate("/api/admin/provider");
      toast.setFlash(
        "Provider Berhasil Didaftarkan",
        `API Provider "${name.trim()}" telah berhasil ditambahkan.`
      );
      router.push("/admin/provider");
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
          <Link href="/admin/provider" className="adm-backbtn" aria-label="Kembali ke provider">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/provider">Provider</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Tambah API Provider</h1>
            <p className="adm-pagehead__sub">Hubungkan sumber layanan eksternal beserta kredensial API-nya.</p>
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
                Nama Provider <span className="adm-label__req">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9]/g, "-")) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"));
                  }
                }}
                placeholder="Contoh: SMM Kings API"
                className="adm-input"
              />
            </div>

            <div>
              <label className="adm-label">
                Slug Provider
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                placeholder="smm-kings-api"
                className="adm-input is-mono"
              />
            </div>
          </div>

          <div>
            <label className="adm-label">
              URL Endpoint API Provider <span className="adm-label__req">*</span>
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://provider.com/api/v2"
              className="adm-input is-mono"
            />
            <p className="adm-hint">
              URL endpoint API penyedia untuk melakukan request order, balance check, dan status layanan.
            </p>
          </div>

          <div>
            <label className="adm-label">
              API Key Provider <span className="adm-label__req">*</span>
            </label>
            <input
              type="text"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Masukkan API Key yang diberikan provider..."
              className="adm-input is-mono"
            />
          </div>

          <div>
            <label className="adm-label">
              Saldo Deposit Awal ($)
            </label>
            <input
              type="number"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="adm-input is-mono"
            />
          </div>

          <div className="adm-formcard__foot">
            <Link
              href="/admin/provider"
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
                  <span>Simpan Provider</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
