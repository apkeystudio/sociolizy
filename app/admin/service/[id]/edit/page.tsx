"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function EditServicePage() {
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const id = params?.id as string;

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
  const [hasGeneratedDraft, setHasGeneratedDraft] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAiDescription = async (saveDirectly = false) => {
    if (!serviceName.trim()) {
      toast.error("Nama Layanan Diperlukan", "Silakan isi nama layanan terlebih dahulu sebagai acuan AI.");
      return;
    }

    setIsGeneratingAi(true);
    setHasGeneratedDraft(false);
    try {
      const res = await fetch("/api/admin/service/generate-desc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: Number(id),
          service_name: serviceName,
          id_category: idCategory ? Number(idCategory) : undefined,
          idea: aiIdea,
          min: Number(min) || undefined,
          max: Number(max) || undefined,
          save_to_db: saveDirectly,
        }),
      });

      const json = await res.json();
      if (json.success && json.description) {
        setDesc(json.description);
        clientCache.invalidate("/api/admin/service");

        if (saveDirectly) {
          toast.success(
            "Tersimpan ke Database!",
            "Deskripsi AI berhasil dibuat dan langsung disimpan ke database."
          );
        } else {
          setHasGeneratedDraft(true);
          toast.success(
            "Deskripsi AI Siap (Draft)",
            "Deskripsi berhasil diisi ke form. Klik 'Simpan Perubahan' di bawah untuk menyimpannya permanen."
          );
        }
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
    async function loadData() {
      try {
        const [srvRes, catRes, provRes] = await Promise.all([
          fetch(`/api/admin/service/${id}`),
          fetch(`/api/admin/category`),
          fetch(`/api/admin/provider`),
        ]);

        const srvJson = await srvRes.json();
        const catJson = await catRes.json();
        const provJson = await provRes.json();

        if (catJson.success && catJson.data) {
          setCategories(catJson.data);
        }

        if (provJson.success && provJson.data) {
          setProviders(provJson.data);
        }

        if (srvJson.success && srvJson.data) {
          const s = srvJson.data;
          setIdCategory(String(s.id_category || ""));
          setIdApiProvider(String(s.id_api_provider || ""));
          setServiceName(s.service_name || "");
          setSlug(s.slug || "");
          setServiceId(s.service_id || "");
          setMin(String(s.min || 100));
          setMax(String(s.max || 10000));
          setDesc(s.desc || "");
          setRateApi(String(s.rate_api || 0));
          setRateSale(String(s.rate_sale || 0));
        } else {
          setError(srvJson.message || "Layanan tidak ditemukan");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal memuat layanan.");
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
      const res = await fetch(`/api/admin/service/${id}`, {
        method: "PUT",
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
        const errorMsg = json.message || "Gagal memperbarui layanan";
        setError(errorMsg);
        toast.error("Gagal Memperbarui Layanan", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/service");
      toast.setFlash(
        "Layanan Berhasil Diperbarui",
        `Perubahan data layanan "${serviceName.trim()}" berhasil disimpan.`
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
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Layanan #{id}</h1>
            <p className="adm-pagehead__sub">Perbarui harga, rentang pesanan, dan deskripsi layanan.</p>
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
        <div className="adm-formcard"><div className="adm-loading"><Loader2 className="w-6 h-6 animate-spin" /><p>Memuat data layanan...</p></div></div>
      ) : (
        <div className="adm-formcard">
          <form onSubmit={handleSubmit} className="adm-formcard__body">
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Kategori Layanan <span className="adm-label__req">*</span>
                </label>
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
                Nama Layanan
              </label>
              <input
                type="text"
                required
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="adm-input"
              />
            </div>

            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Service ID Provider
                </label>
                <input
                  type="text"
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="adm-input is-mono"
                />
              </div>

              <div>
                <label className="adm-label">
                  Slug Layanan
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                  className="adm-input is-mono"
                />
              </div>
            </div>

            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Minimal Order (min)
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
                  Maksimal Order (max)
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
                  className="adm-input is-mono"
                />
              </div>

              <div>
                <label className="adm-label">
                  Harga Jual Member (rate_sale) ($)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={rateSale}
                  onChange={(e) => setRateSale(e.target.value)}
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
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateAiDescription(true)}
                    disabled={isGeneratingAi || !serviceName.trim()}
                    className="adm-btn adm-btn--sm adm-btn--primary"
                    title="Generate dengan Gemini AI dan langsung simpan permanen ke database"
                  >
                    {isGeneratingAi ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Memproses...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate &amp; Simpan ke DB</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGenerateAiDescription(false)}
                    disabled={isGeneratingAi || !serviceName.trim()}
                    className="adm-btn adm-btn--sm"
                    title="Generate ke form di bawah untuk direview/diedit manual terlebih dahulu"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate ke Form (Draft)</span>
                  </button>
                </div>
              </div>

              {hasGeneratedDraft && (
                <div className="adm-notice adm-notice--warning">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Deskripsi AI telah diisi ke textarea di bawah (Draft).</strong> Anda dapat meninjau atau mengedit teksnya, lalu klik tombol <strong>"Update Layanan"</strong> di bagian paling bawah untuk menyimpannya permanen ke database.
                  </span>
                </div>
              )}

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
                    <span>Update Layanan</span>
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
