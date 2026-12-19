"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function CreatePlatformPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama platform wajib diisi");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, icon }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal menyimpan platform";
        setError(errorMsg);
        toast.error("Gagal Menambahkan Platform", errorMsg);
        setIsLoading(false);
        return;
      }

      clientCache.invalidate("/api/admin/platform");
      toast.setFlash(
        "Platform Berhasil Dibuat",
        `Platform "${name.trim()}" telah berhasil ditambahkan.`
      );
      router.push("/admin/platform");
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
          <Link href="/admin/platform" className="adm-backbtn" aria-label="Kembali ke platform">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/platform">Platform</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Tambah Platform</h1>
            <p className="adm-pagehead__sub">Tambahkan platform media sosial sebagai induk kategori layanan.</p>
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
          <div>
            <label className="adm-label">
              Nama Platform <span className="adm-label__req">*</span>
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
              placeholder="Contoh: Instagram"
              className="adm-input"
            />
          </div>

          <div>
            <label className="adm-label">
              Slug (URL friendly)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
              placeholder="instagram"
              className="adm-input is-mono"
            />
          </div>

          <div>
            <label className="adm-label">
              Icon URL / Teks (Opsional)
            </label>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="/icons/instagram.svg"
              className="adm-input"
            />
          </div>

          <div className="adm-formcard__foot">
            <Link
              href="/admin/platform"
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
                  <span>Simpan Platform</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
