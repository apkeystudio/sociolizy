"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle, FileText } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
  platform?: {
    name: string;
  };
}

export default function CreateDataDetailPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [idCategory, setIdCategory] = useState("");
  const [conteks, setConteks] = useState("");

  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/category");
        const json = await res.json();
        if (json.success && json.data) {
          setCategories(json.data);
          if (json.data.length > 0) {
            setIdCategory(String(json.data[0].id));
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoadingCategories(false);
      }
    }
    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCategory) {
      setError("Please select a category first.");
      return;
    }
    if (!conteks.trim()) {
      setError("Context content (conteks) is required.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/data-detail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_category: Number(idCategory),
          conteks: conteks.trim(),
        }),
      });

      const json = await res.json();

      if (json.success) {
        clientCache.invalidate("/api/admin/data-detail");
        toast.success("Success", "Data detail created successfully.");
        router.push("/admin/data-detail");
      } else {
        setError(json.message || "Failed to save data detail.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error occurred while saving data.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="adm-formpage adm-formpage--narrow">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/data-detail" className="adm-backbtn" aria-label="Kembali ke data detail">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/data-detail">Data Detail</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Add Data Detail</h1>
            <p className="adm-pagehead__sub">Tambahkan konteks referensi untuk membantu AI mengekstrak detail layanan.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="adm-notice adm-notice--danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="adm-formcard">
        <form onSubmit={handleSubmit} className="adm-formcard__body">
          <div>
            <label className="adm-label">Select Category <span className="adm-label__req">*</span></label>
            {isLoadingCategories ? (
              <div className="adm-notice">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading categories...</span>
              </div>
            ) : (
              <select
                value={idCategory}
                onChange={(e) => setIdCategory(e.target.value)}
                required
                className="adm-select"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.platform?.name ? `[${c.platform.name}] ` : ""}
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
              <label className="adm-label !mb-0">Context Content (conteks) <span className="adm-label__req">*</span></label>
              <span className="adm-tag">Bisa memakai {"{title}"}</span>
            </div>
            <textarea
              rows={12}
              value={conteks}
              onChange={(e) => setConteks(e.target.value)}
              placeholder="Write your reference context here. Use {title} to dynamically insert the service title..."
              required
              className="adm-textarea is-mono"
            />
            <p className="adm-hint">
              Catatan: Gunakan konteks ini untuk panduan umum kategori (misal: format link, akun harus publik). AI akan mengekstrak detail spesifik (seperti Refill, Instant, &amp; Kecepatan) secara akurat dari nama masing-masing layanan dan tidak akan menambahkan klaim jika tidak ada pada nama layanan.
            </p>
          </div>

          <div className="adm-formcard__foot">
            <Link href="/admin/data-detail" className="adm-btn adm-btn--ghost">Cancel</Link>
            <button type="submit" disabled={isSaving || isLoadingCategories} className="adm-btn adm-btn--primary">
              {isSaving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>Saving...</span></>
              ) : (
                <><Save className="w-4 h-4" /><span>Save Data Detail</span></>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
