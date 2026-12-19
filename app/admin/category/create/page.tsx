"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function CreateCategoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [idPlatform, setIdPlatform] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

  const [isLoadingPlatforms, setIsLoadingPlatforms] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPlatforms() {
      try {
        const res = await fetch("/api/admin/platform");
        const json = await res.json();
        if (json.success && json.data) {
          setPlatforms(json.data);
          if (json.data.length > 0) {
            setIdPlatform(String(json.data[0].id));
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoadingPlatforms(false);
      }
    }
    loadPlatforms();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idPlatform) {
      setError("Silakan buat platform terlebih dahulu jika belum ada.");
      return;
    }
    if (!name.trim()) {
      setError("Nama kategori wajib diisi");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/category", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_platform: Number(idPlatform),
          name,
          slug,
          description,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal menyimpan kategori";
        setError(errorMsg);
        toast.error("Gagal Menambahkan Kategori", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/category");
      toast.setFlash(
        "Kategori Berhasil Dibuat",
        `Kategori "${name.trim()}" telah berhasil ditambahkan.`
      );
      router.push("/admin/category");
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
          <Link href="/admin/category" className="adm-backbtn" aria-label="Kembali ke kategori">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/category">Kategori</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Tambah Kategori</h1>
            <p className="adm-pagehead__sub">Buat kategori layanan baru di bawah platform media sosial.</p>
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
              Pilih Platform Induk <span className="adm-label__req">*</span>
            </label>
            {isLoadingPlatforms ? (
              <div className="p-2 text-xs text-zinc-400">Memuat platform...</div>
            ) : platforms.length === 0 ? (
              <div className="adm-notice adm-notice--warning">
                Belum ada platform di database. Silakan{" "}
                <Link href="/admin/platform/create" className="font-bold underline text-zinc-900">
                  Tambah Platform
                </Link>{" "}
                terlebih dahulu.
              </div>
            ) : (
              <select
                value={idPlatform}
                onChange={(e) => setIdPlatform(e.target.value)}
                required
                className="adm-select"
              >
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="adm-label">
              Nama Kategori <span className="adm-label__req">*</span>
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
              placeholder="Contoh: Instagram Followers Indonesia"
              className="adm-input"
            />
          </div>

          <div>
            <label className="adm-label">
              Slug Kategori (URL friendly)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
              placeholder="instagram-followers-indonesia"
              className="adm-input is-mono"
            />
          </div>

          <div>
            <label className="adm-label">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi layanan kategori ini..."
              className="adm-textarea"
            />
          </div>

          <div className="adm-formcard__foot">
            <Link
              href="/admin/category"
              className="adm-btn adm-btn--ghost"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSaving || platforms.length === 0}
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
                  <span>Simpan Kategori</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
