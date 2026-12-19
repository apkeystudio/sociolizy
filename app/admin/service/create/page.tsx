"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle, Sparkles } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function CreateServicePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [idCategory, setIdCategory] = useState("");
  const [idApiProvider, setIdApiProvider] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [slug, setSlug] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [min, setMin] = useState("100");
  const [max, setMax] = useState("10000");
  const [desc, setDesc] = useState("");
  const [rateApi, setRateApi] = useState("0");
  const [rateSale, setRateSale] = useState("0");

  // AI Description Generation State
  const [aiIdea, setAiIdea] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAiDescription = async () => {
    if (!serviceName.trim()) {
      toast.error("Nama Layanan Diperlukan", "Silakan ketik nama layanan terlebih dahulu sebagai referensi AI.");
      return;
    }

    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/admin/service/generate-desc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_name: serviceName,
          id_category: idCategory ? Number(idCategory) : undefined,
          idea: aiIdea,
          min: Number(min) || undefined,
          max: Number(max) || undefined,
          save_to_db: false,
        }),
      });

      const json = await res.json();
      if (json.success && json.description) {
        setDesc(json.description);
        toast.success("Deskripsi AI Berhasil", "Deskripsi layanan berhasil dibuat oleh AI!");
      } else {
        toast.error("Gagal Generate AI", json.message || "Gagal menghasilkan deskripsi.");
      }
    } catch (err: any) {
      toast.error("Kesalahan Jaringan", err?.message || "Terjadi kesalahan saat memanggil AI.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  useEffect(() => {
    async function loadInitial() {
      try {
        const [catRes, provRes] = await Promise.all([
          fetch("/api/admin/category"),
          fetch("/api/admin/provider"),
        ]);
        const catJson = await catRes.json();
        const provJson = await provRes.json();

        if (catJson.success && catJson.data) {
          setCategories(catJson.data);
          if (catJson.data.length > 0) {
            setIdCategory(String(catJson.data[0].id));
          }
        }

        if (provJson.success && provJson.data) {
          setProviders(provJson.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoadingInitial(false);
      }
    }
    loadInitial();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCategory) {
      setError("Silakan pilih kategori terlebih dahulu.");
      return;
    }
    if (!serviceName.trim() || !serviceId.trim()) {
      setError("Nama layanan dan Service ID provider wajib diisi");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/service", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_category: Number(idCategory),
          id_api_provider: idApiProvider ? Number(idApiProvider) : null,
          service_name: serviceName,
          slug,
          service_id: serviceId,
          min: Number(min),
          max: Number(max),
          desc,
          rate_api: Number(rateApi),
          rate_sale: Number(rateSale),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        const errorMsg = json.message || "Gagal menyimpan layanan";
        setError(errorMsg);
        toast.error("Gagal Menambahkan Layanan", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/service");
      toast.setFlash(
        "Layanan Berhasil Dibuat",
        `Layanan "${serviceName.trim()}" telah berhasil ditambahkan ke katalog.`
      );
      router.push("/admin/service");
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
          <Link href="/admin/service" className="adm-backbtn" aria-label="Kembali ke layanan">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/service">Layanan</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <h1 className="adm-pagehead__title">Tambah Layanan</h1>
            <p className="adm-pagehead__sub">Lengkapi katalog layanan, harga, dan deskripsi untuk member.</p>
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
                Kategori Layanan <span className="adm-label__req">*</span>
              </label>
              {isLoadingInitial ? (
                <div className="p-2 text-xs text-zinc-400">Memuat kategori...</div>
              ) : categories.length === 0 ? (
                <div className="adm-notice adm-notice--warning">
                  Belum ada kategori di database. Silakan{" "}
                  <Link href="/admin/category/create" className="font-bold underline text-zinc-900">
                    Tambah Kategori
                  </Link>{" "}
                  terlebih dahulu.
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
                      {c.platform?.name ? `[${c.platform.name}] ` : ""}{c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="adm-label">
                API Provider (Sumber Layanan)
              </label>
              <select
                value={idApiProvider}
                onChange={(e) => setIdApiProvider(e.target.value)}
                className="adm-select"
              >
                <option value="">Manual (Tanpa API Provider)</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.slug}){p.uuid ? ` [${p.uuid.slice(0, 8)}...]` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="adm-label">
              Nama Layanan (service_name) <span className="adm-label__req">*</span>
            </label>
            <input
              type="text"
              required
              value={serviceName}
              onChange={(e) => {
                setServiceName(e.target.value);
                if (!slug || slug === serviceName.toLowerCase().replace(/[^a-z0-9]/g, "-")) {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"));
                }
              }}
              placeholder="Contoh: Instagram Followers Indonesia [Real Aktif]"
              className="adm-input"
            />
          </div>

          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Service ID Provider (service_id) <span className="adm-label__req">*</span>
              </label>
              <input
                type="text"
                required
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                placeholder="1042"
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">
                Slug Layanan
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                placeholder="ig-followers-indo-real"
                className="adm-input is-mono"
              />
            </div>
          </div>

          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Minimal Pesanan (min)
              </label>
              <input
                type="number"
                value={min}
                onChange={(e) => setMin(e.target.value)}
                className="adm-input"
              />
            </div>

            <div>
              <label className="adm-label">
                Maksimal Pesanan (max)
              </label>
              <input
                type="number"
                value={max}
                onChange={(e) => setMax(e.target.value)}
                className="adm-input"
              />
            </div>
          </div>

          <div className="adm-grid-2">
            <div>
              <label className="adm-label">
                Harga Modal Provider (rate_api) ($)
              </label>
              <input
                type="number"
                step="0.0001"
                value={rateApi}
                onChange={(e) => setRateApi(e.target.value)}
                placeholder="0.0450"
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">
                Harga Jual ke Member (rate_sale) ($)
              </label>
              <input
                type="number"
                step="0.0001"
                value={rateSale}
                onChange={(e) => setRateSale(e.target.value)}
                placeholder="0.0540"
                className="adm-input is-mono"
              />
            </div>
          </div>

          {/* Description Section with AI Assistant */}
          <div className="adm-subcard">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="adm-label text-zinc-900">
                  Deskripsi Layanan (desc)
                </label>
                <p className="text-[11px] text-zinc-400">
                  Ketik manual atau gunakan AI untuk membuat deskripsi profesional otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiDescription}
                disabled={isGeneratingAi || !serviceName.trim()}
                className="adm-btn adm-btn--sm self-start"
                title="Generate deskripsi menggunakan Google Gemini AI"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghasilkan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-zinc-900" />
                    <span>Generate AI</span>
                  </>
                )}
              </button>
            </div>

            <div>
              <label className="adm-label">
                Ide / Petunjuk Tambahan untuk AI (Opsional)
              </label>
              <input
                type="text"
                value={aiIdea}
                onChange={(e) => setAiIdea(e.target.value)}
                placeholder="Misal: Format link target khusus, instruksi akun publik, atau catatan tambahan (opsional)..."
                className="adm-input"
              />
              <p className="adm-hint">
                AI akan menyusun deskripsi murni berdasarkan data nama layanan (refill &amp; instant hanya ditambahkan bila ada pada nama layanan).
              </p>
            </div>

            <div>
              <textarea
                rows={5}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Deskripsi layanan akan tampil di sini..."
                className="adm-textarea"
              />
            </div>
          </div>

          <div className="adm-formcard__foot">
            <Link
              href="/admin/service"
              className="adm-btn adm-btn--ghost"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSaving || categories.length === 0}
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
                  <span>Simpan Layanan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
