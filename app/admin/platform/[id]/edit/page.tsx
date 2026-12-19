"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function EditPlatformPage() {
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const id = params?.id as string;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/admin/platform/${id}`);
        const json = await res.json();
        if (json.success && json.data) {
          setName(json.data.name || "");
          setSlug(json.data.slug || "");
          setIcon(json.data.icon || "");
        } else {
          setError(json.message || "Platform tidak ditemukan");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal memuat platform.");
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
      const res = await fetch(`/api/admin/platform/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, icon }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal memperbarui platform";
        setError(errorMsg);
        toast.error("Gagal Memperbarui Platform", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/platform");
      toast.setFlash(
        "Platform Berhasil Diperbarui",
        `Perubahan data platform "${name.trim()}" berhasil disimpan.`
      );
      router.push("/admin/platform");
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
          <Link href="/admin/platform" className="adm-backbtn" aria-label="Kembali ke platform">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/platform">Platform</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Platform #{id}</h1>
            <p className="adm-pagehead__sub">Perbarui nama, slug, dan ikon platform media sosial.</p>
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
        <div className="adm-formcard"><div className="adm-loading"><Loader2 className="w-6 h-6 animate-spin" /><p>Memuat data platform...</p></div></div>
      ) : (
        <div className="adm-formcard">
          <form onSubmit={handleSubmit} className="adm-formcard__body">
            <div>
              <label className="adm-label">
                Nama Platform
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
                Slug Platform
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
                Icon URL / Teks
              </label>
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="adm-input"
              />
            </div>

            <div className="adm-formcard__foot">
              <Link
                href="/admin/platform"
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
                    <span>Update Platform</span>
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
