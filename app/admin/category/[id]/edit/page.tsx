"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function EditCategoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const id = params?.id as string;

  const [platforms, setPlatforms] = useState<any[]>([]);
  const [idPlatform, setIdPlatform] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, platRes] = await Promise.all([
          fetch(`/api/admin/category/${id}`),
          fetch(`/api/admin/platform`),
        ]);

        const catJson = await catRes.json();
        const platJson = await platRes.json();

        if (platJson.success && platJson.data) {
          setPlatforms(platJson.data);
        }

        if (catJson.success && catJson.data) {
          setName(catJson.data.name || "");
          setSlug(catJson.data.slug || "");
          setDescription(catJson.data.description || "");
          setIdPlatform(String(catJson.data.id_platform || ""));
        } else {
          setError(catJson.message || "Kategori tidak ditemukan");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal memuat kategori.");
      } finally {
        setIsLoading(false);
      }
    }
    if (id) loadData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/category/${id}`, {
        method: "PUT",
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
        const errorMsg = json.message || "Gagal memperbarui kategori";
        setError(errorMsg);
        toast.error("Gagal Memperbarui Kategori", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/category");
      toast.setFlash(
        "Kategori Berhasil Diperbarui",
        `Perubahan data kategori "${name.trim()}" berhasil disimpan.`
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
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Kategori #{id}</h1>
            <p className="adm-pagehead__sub">Perbarui informasi kategori tanpa mengubah relasi platform.</p>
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
        <div className="adm-formcard"><div className="adm-loading"><Loader2 className="w-6 h-6 animate-spin" /><p>Memuat data kategori...</p></div></div>
      ) : (
        <div className="adm-formcard">
          <form onSubmit={handleSubmit} className="adm-formcard__body">
            <div>
              <label className="adm-label">
                Platform Induk
              </label>
              <select
                value={idPlatform}
                onChange={(e) => setIdPlatform(e.target.value)}
                className="adm-select"
              >
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="adm-label">
                Nama Kategori
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="adm-input"
              />
            </div>

            <div>
              <label className="adm-label">
                Slug Kategori
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">
                Deskripsi
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="adm-textarea"
              />
            </div>

            <div className="adm-formcard__foot">
              <Link
                href="/admin/category"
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
                    <span>Update Kategori</span>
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
