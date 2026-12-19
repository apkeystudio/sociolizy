"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Loader2,
  LayoutTemplate,
  Globe,
  Plus,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { generateSlug } from "@/lib/blog-utils";
import { STARTER_TEMPLATES } from "@/lib/page-builder-types";

export default function CreateCustomPageBuilder() {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [description, setDescription] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("landing_promo");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Auto-generate slug when title changes unless manually edited
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isSlugManual) {
      setSlug(generateSlug(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Required", "Please provide a title for the page.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/admin/page-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || undefined,
          template_id: selectedTemplate,
          status,
          meta_title: metaTitle.trim() || title.trim(),
          meta_description: metaDescription.trim() || description.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        toast.success("Page Created", "Redirecting to visual Drag & Drop editor...");
        router.push(`/admin/page-builder/${json.data.id}/edit`);
      } else {
        toast.error("Failed to Create", json.message || "An error occurred.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "Unable to connect to server.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="adm-formpage">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/page-builder" className="adm-backbtn" aria-label="Kembali ke daftar halaman">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/page-builder">Page Builder</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Tambah</span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="adm-pagehead__title">Create New Custom Page</h1>
              <span className="adm-tag">New</span>
            </div>
            <p className="adm-pagehead__sub">Pilih starter layout, atur slug, lalu lanjutkan ke editor visual drag &amp; drop.</p>
          </div>
        </div>
        <div className="adm-pagehead__actions">
          <Link href="/admin/page-builder" className="adm-btn">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Pages</span>
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="adm-formpage">
        <div className="adm-formcard">
          <div className="adm-formcard__head">
            <div>
              <h2 className="adm-formcard__title"><Sparkles /><span>Page Details</span></h2>
              <p className="adm-formcard__sub">Informasi dasar halaman dan alamat URL publiknya.</p>
            </div>
          </div>
          <div className="adm-formcard__body">
            <div>
              <label className="adm-label">Page Title <span className="adm-label__req">*</span></label>
              <input
                type="text"
                required
                placeholder="e.g. VIP Reseller Promotion 2026"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="adm-input font-semibold"
              />
            </div>

            <div>
              <label className="adm-label">Custom Route URL Slug <span className="adm-label__req">*</span></label>
              <div className="adm-inputgroup">
                <span className="adm-inputgroup__addon">https://domain.com/</span>
                <input
                  type="text"
                  required
                  placeholder="vip-reseller-promo"
                  value={slug}
                  onChange={(e) => {
                    setIsSlugManual(true);
                    setSlug(generateSlug(e.target.value));
                  }}
                  className="adm-inputgroup__input is-mono"
                />
              </div>
              <p className="adm-hint">
                Halaman dapat diakses langsung di <code className="font-mono text-[#09090b]">/{slug || "slug"}</code>
              </p>
            </div>

            <div>
              <label className="adm-label">Short Description / Summary</label>
              <textarea
                rows={3}
                placeholder="Brief summary displayed on social shares and preview cards..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="adm-textarea"
              />
            </div>

            <div>
              <label className="adm-label">Publication Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="adm-select"
              >
                <option value="DRAFT">Draft (Only accessible by admin)</option>
                <option value="PUBLISHED">Published (Immediately live for public)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="adm-formcard">
          <div className="adm-formcard__head">
            <div>
              <h2 className="adm-formcard__title"><LayoutTemplate /><span>Select Starter Layout</span></h2>
              <p className="adm-formcard__sub">Mulai dari kanvas kosong atau gunakan salah satu preset siap pakai.</p>
            </div>
          </div>
          <div className="adm-formcard__body">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                onClick={() => setSelectedTemplate("blank")}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedTemplate === "blank"
                    ? "border-[#09090b] bg-[#f4f4f5] ring-1 ring-[#09090b]"
                    : "border-[#e4e4e7] hover:border-[#d4d4d8] bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm text-[#09090b]">Blank Canvas</span>
                  {selectedTemplate === "blank" && <CheckCircle2 className="w-4 h-4 text-[#09090b]" />}
                </div>
                <p className="text-xs text-[#71717a] leading-relaxed">
                  Start with a clean, empty canvas and add custom blocks one by one.
                </p>
              </div>

              {STARTER_TEMPLATES.map((tmpl) => (
                <div
                  key={tmpl.id}
                  onClick={() => setSelectedTemplate(tmpl.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedTemplate === tmpl.id
                      ? "border-[#09090b] bg-[#f4f4f5] ring-1 ring-[#09090b]"
                      : "border-[#e4e4e7] hover:border-[#d4d4d8] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-[#09090b]">{tmpl.name}</span>
                    {selectedTemplate === tmpl.id && <CheckCircle2 className="w-4 h-4 text-[#09090b]" />}
                  </div>
                  <p className="text-xs text-[#71717a] leading-relaxed">{tmpl.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="adm-formcard">
          <div className="adm-formcard__head">
            <div>
              <h2 className="adm-formcard__title"><Globe /><span>Search Engine Optimization (SEO) &amp; Social Meta</span></h2>
              <p className="adm-formcard__sub">Opsional. Biarkan kosong untuk memakai judul dan deskripsi halaman.</p>
            </div>
          </div>
          <div className="adm-formcard__body">
            <div>
              <label className="adm-label">Meta Title</label>
              <input
                type="text"
                placeholder={title ? `${title} | Sociolizy` : "Custom title tag for Google..."}
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className="adm-input"
              />
            </div>
            <div>
              <label className="adm-label">Meta Description</label>
              <textarea
                rows={2}
                placeholder="Description snippet displayed in Google search results..."
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="adm-textarea"
              />
            </div>
            <div className="adm-formcard__foot">
              <Link href="/admin/page-builder" className="adm-btn">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isCreating}
                className="adm-btn adm-btn--primary"
              >
                {isCreating ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Creating Page...</span></>
                ) : (
                  <><Plus className="w-4 h-4" /><span>Create &amp; Open Builder</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
