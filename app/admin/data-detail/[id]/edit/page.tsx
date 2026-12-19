"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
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

export default function EditDataDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { toast } = useToast();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [idCategory, setIdCategory] = useState("");
  const [conteks, setConteks] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, itemRes] = await Promise.all([
          fetch("/api/admin/category"),
          fetch(`/api/admin/data-detail/${id}`),
        ]);

        const catJson = await catRes.json();
        const itemJson = await itemRes.json();

        if (catJson.success && catJson.data) {
          setCategories(catJson.data);
        }

        if (itemJson.success && itemJson.data) {
          setIdCategory(String(itemJson.data.id_category));
          setConteks(itemJson.data.conteks || "");
        } else {
          setError(itemJson.message || "Data detail not found.");
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load data from server.");
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      loadData();
    }
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCategory) {
      setError("Please select a category.");
      return;
    }
    if (!conteks.trim()) {
      setError("Context content (conteks) is required.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/data-detail/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_category: Number(idCategory),
          conteks: conteks.trim(),
        }),
      });

      const json = await res.json();

      if (json.success) {
        clientCache.invalidate("/api/admin/data-detail");
        toast.success("Success", "Data detail updated successfully.");
        router.push("/admin/data-detail");
      } else {
        setError(json.message || "Failed to update data detail.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error occurred while saving data.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-lg border border-[#e4e4e7]">
        <Loader2 className="w-7 h-7 animate-spin text-zinc-900 mb-2" />
        <span className="text-xs text-zinc-400">Loading data detail #{id}...</span>
      </div>
    );
  }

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
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Data Detail #{id}</h1>
            <p className="adm-pagehead__sub">Perbarui kategori dan konteks referensi untuk ekstraksi AI.</p>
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
            <button type="submit" disabled={isSaving} className="adm-btn adm-btn--primary">
              {isSaving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>Saving...</span></>
              ) : (
                <><Save className="w-4 h-4" /><span>Save Changes</span></>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
