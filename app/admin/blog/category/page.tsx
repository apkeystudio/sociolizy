"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  FolderTree,
  Plus,
  Search,
  Edit,
  Trash2,
  Loader2,
  RefreshCw,
  FileText,
  X,
  Save,
  Palette,
  ArrowLeft,
} from "lucide-react";
import ConfirmModal from "@/app/admin/components/confirm-modal";
import { useToast } from "@/app/admin/components/toast-context";
import { generateSlug, CATEGORY_COLORS, getCategoryBadgeClass } from "@/lib/blog-utils";

export default function AdminBlogCategoryPage() {
  const { toast } = useToast();

  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  // Modal State for Create & Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formColor, setFormColor] = useState("emerald");
  const [isSaving, setIsSaving] = useState(false);

  // Delete Modal
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: number | null;
    name: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    id: null,
    name: "",
    isDeleting: false,
  });

  const fetchCategories = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch("/api/admin/blog/category");
      const json = await res.json();
      if (json.success) {
        setCategories(json.data || []);
      } else {
        toast.error("Failed to load categories", json.message || "An error occurred.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "Unable to connect to the server.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormName("");
    setFormSlug("");
    setFormDesc("");
    setFormColor("emerald");
    setModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (cat: any) => {
    setEditingCategory(cat);
    setFormName(cat.name || "");
    setFormSlug(cat.slug || "");
    setFormDesc(cat.description || "");
    setFormColor(cat.color || "emerald");
    setModalOpen(true);
  };

  // Handle Save (Create or Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Validation Error", "Category name is required.");
      return;
    }

    setIsSaving(true);
    const cleanSlug = formSlug.trim() || generateSlug(formName);

    try {
      const isEdit = !!editingCategory;
      const url = isEdit
        ? `/api/admin/blog/category/${editingCategory.id}`
        : "/api/admin/blog/category";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          slug: cleanSlug,
          description: formDesc.trim() || null,
          color: formColor,
        }),
      });

      const json = await res.json();

      if (json.success) {
        toast.success(
          isEdit ? "Category Updated" : "Category Created",
          `Category "${formName}" has been saved.`
        );
        setModalOpen(false);
        fetchCategories();
      } else {
        toast.error("Failed to Save", json.message || "An error occurred.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network Error", "Failed to save category.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Delete
  const handleConfirmDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      const res = await fetch(`/api/admin/blog/category/${deleteModal.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        toast.success("Category Deleted", `Category "${deleteModal.name}" was deleted.`);
        setCategories((prev) => prev.filter((c) => c.id !== deleteModal.id));
        setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false });
      } else {
        toast.error("Failed to Delete", json.message || "Failed to delete category.");
        setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
      }
    } catch (err) {
      toast.error("Network Error", "An error occurred while deleting.");
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-12">
      {/* Main Table */}
      <section className="adm-tablecard" aria-label="Daftar Kategori Blog">
        {/* Tier 1: Header */}
        <div className="adm-tablecard__head">
          <div className="adm-tablecard__heading">
            <h2 className="adm-tablecard__title">Blog Categories</h2>
            <span className="adm-tablecard__count">{categories.length}</span>
          </div>

          <div className="adm-tablecard__tools">
            <Link
              href="/admin/blog"
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Kembali ke daftar artikel"
              aria-label="Kembali ke daftar artikel"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={fetchCategories}
              disabled={isRefreshing}
              className="adm-btn adm-btn--sm adm-btn--icon"
              title="Refresh list"
              aria-label="Refresh list"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="adm-btn adm-btn--sm adm-btn--primary"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Filter Row */}
        <div className="adm-filterbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter kategori blog">
            <button type="button" role="tab" aria-selected="true" className="adm-tab is-active">
              <span>Semua</span>
              <span className="adm-tab__count">{categories.length}</span>
            </button>
          </div>

          <div className="adm-filterbar__tools">
            <div className="adm-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                placeholder="Search category name or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari kategori blog"
              />
            </div>
          </div>
        </div>

        <div className="adm-tablewrap">
          {isLoading ? (
            <div className="adm-tablecard__state">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
              <p>Loading categories...</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="adm-tablecard__state">
              <span className="adm-tablecard__state-icon">
                <FolderTree />
              </span>
              <b>{search ? "No categories found" : "No categories yet"}</b>
              <p>
                {search
                  ? "Coba kata kunci lain atau reset pencarian."
                  : "Buat kategori pertama untuk mengelompokkan artikel blog."}
              </p>
              {!search && (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="adm-btn adm-btn--sm adm-btn--primary mt-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Category</span>
                </button>
              )}
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>URL Slug</th>
                  <th>Description</th>
                  <th className="text-center">Article Count</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((cat) => (
                  <tr key={cat.id}>
                    <td>
                      <span className={`px-3 py-1 rounded-lg text-xs font-bold ${getCategoryBadgeClass(cat.color)}`}>
                        {cat.name}
                      </span>
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs text-zinc-500">
                      /blog?category={cat.slug}
                    </td>
                    <td className="max-w-xs truncate text-xs text-zinc-600">
                      {cat.description || <span className="italic text-zinc-400">No description</span>}
                    </td>
                    <td className="whitespace-nowrap text-center">
                      <span className="inline-flex rounded-full border border-[#e4e4e7] bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                        {cat._count?.articles ?? 0} Posts
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(cat)}
                          className="adm-iconbtn"
                          title="Edit category"
                          aria-label={`Edit category ${cat.name}`}
                        >
                          <Edit />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteModal({
                              isOpen: true,
                              id: cat.id,
                              name: cat.name,
                              isDeleting: false,
                            })
                          }
                          className="adm-iconbtn adm-iconbtn--danger"
                          title="Delete category"
                          aria-label={`Delete category ${cat.name}`}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal-panel w-full max-w-md overflow-hidden">
            <div className="adm-modal-head adm-modal-head--center">
              <h3 className="adm-modal-title">
                {editingCategory ? "Edit Category" : "Add New Category"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="adm-iconbtn"
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSave} className="adm-modal-body">
              <div>
                <label className="adm-label">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Instagram Growth"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (!editingCategory) {
                      setFormSlug(generateSlug(e.target.value));
                    }
                  }}
                  className="adm-input font-semibold"
                />
              </div>

              <div>
                <label className="adm-label">
                  URL Slug
                </label>
                <input
                  type="text"
                  placeholder="instagram-growth"
                  value={formSlug}
                  onChange={(e) => setFormSlug(generateSlug(e.target.value))}
                  className="adm-input is-mono"
                />
              </div>

              {/* Color Theme Selector */}
              <div>
                <label className="adm-label">
                  Badge Color Theme
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {Object.keys(CATEGORY_COLORS).map((colorKey) => {
                    const badge = CATEGORY_COLORS[colorKey];
                    const isSelected = formColor === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setFormColor(colorKey)}
                        className={`p-2 rounded-xl text-center border text-[11px] font-bold capitalize transition-all ${
                          isSelected
                            ? `${badge.bg} ${badge.text} ${badge.border} ring-2 ring-zinc-900/15 shadow-xs scale-105`
                            : "bg-zinc-50 text-zinc-600 border-[#e4e4e7] hover:bg-zinc-100"
                        }`}
                      >
                        {colorKey}
                      </button>
                    );
                  })}
                </div>

                {/* Live Badge Preview */}
                <div className="adm-subcard flex-row items-center justify-between p-3 mt-3">
                  <span className="text-[11px] text-zinc-500 font-medium">Badge Preview:</span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${getCategoryBadgeClass(formColor)}`}>
                    {formName || "Category Name"}
                  </span>
                </div>
              </div>

              <div>
                <label className="adm-label">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Short explanation of this category topic..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="adm-textarea resize-none"
                />
              </div>

              <div className="pt-3 border-t border-[#e4e4e7] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="adm-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="adm-btn adm-btn--primary"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{editingCategory ? "Save Changes" : "Create Category"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Blog Category"
        message={`Are you sure you want to delete category "${deleteModal.name}"? Articles assigned to this category will not be deleted; their category will be unassigned.`}
        confirmText="Delete Category"
        cancelText="Cancel"
        isLoading={deleteModal.isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteModal({ isOpen: false, id: null, name: "", isDeleting: false })}
      />
    </div>
  );
}
