"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { clientCache } from "@/lib/client-cache";

export default function EditProviderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const id = params?.id as string;

  const [name, setName] = useState("");
  const [uuid, setUuid] = useState("");
  const [slug, setSlug] = useState("");
  const [url, setUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [balance, setBalance] = useState("0");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/admin/provider/${id}`);
        const json = await res.json();
        if (json.success && json.data) {
          setName(json.data.name || "");
          setUuid(json.data.uuid || "");
          setSlug(json.data.slug || "");
          setUrl(json.data.url || "");
          setApiKey(json.data.api_key || "");
          setBalance(String(json.data.balance || 0));
        } else {
          setError(json.message || "Provider tidak ditemukan");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal memuat provider.");
      } finally {
        setIsLoading(false);
      }
    }
    if (id) loadData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apiKey.trim() || !url.trim()) {
      setError("Nama provider, URL Endpoint API, dan API Key wajib diisi");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/provider/${id}`, {
        method: "PUT",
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
        const errorMsg = json.message || "Gagal memperbarui provider";
        setError(errorMsg);
        toast.error("Gagal Memperbarui Provider", errorMsg);
        setIsSaving(false);
        return;
      }

      clientCache.invalidate("/api/admin/provider");
      toast.setFlash(
        "Provider Berhasil Diperbarui",
        `Data provider "${name.trim()}" telah berhasil diperbarui.`
      );
      router.push("/admin/provider");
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
          <Link href="/admin/provider" className="adm-backbtn" aria-label="Kembali ke provider">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/provider">Provider</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Edit #{id}</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Provider #{id}</h1>
            <p className="adm-pagehead__sub">Perbarui endpoint, API key, dan saldo deposit provider.</p>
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
        <div className="adm-formcard"><div className="adm-loading"><Loader2 className="w-6 h-6 animate-spin" /><p>Memuat data provider...</p></div></div>
      ) : (
        <div className="adm-formcard">
          {uuid && (
            <div className="adm-subcard flex-row items-center justify-between mb-5 p-3">
              <div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">UUID Provider</span>
                <span className="text-xs font-mono font-bold text-zinc-800 select-all">{uuid}</span>
              </div>
              <span className="adm-tag">
                Unique
              </span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="adm-formcard__body">
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">
                  Nama Provider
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
                  Slug Provider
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
            </div>

            <div>
              <label className="adm-label">
                API Key Provider
              </label>
              <input
                type="text"
                required
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">
                Saldo Deposit ($)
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
                    <span>Update Provider</span>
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
