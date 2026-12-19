"use client";

import React, { useEffect } from "react";
import { Trash2, AlertTriangle, Info, Loader2, X } from "lucide-react";

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info";
  isLoading?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  type = "danger",
  isLoading = false,
}: ConfirmModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isLoading) onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const iconStyles =
    type === "danger"
      ? "bg-[#fff1f2] text-[#be123c] border-[#fecdd3]"
      : type === "warning"
      ? "bg-[#fffbeb] text-[#b45309] border-[#fde68a]"
      : "bg-[#f4f4f5] text-[#09090b] border-[#e4e4e7]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="adm-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
    >
      <div className="adm-modal-panel max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e4e4e7] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconStyles}`}>
              {type === "danger" && <Trash2 className="w-4 h-4" aria-hidden="true" />}
              {type === "warning" && <AlertTriangle className="w-4 h-4" aria-hidden="true" />}
              {type === "info" && <Info className="w-4 h-4" aria-hidden="true" />}
            </span>
            <h3 className="text-sm font-semibold text-[#09090b] truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="adm-iconbtn"
            title="Tutup dialog"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {message && (
            <div className="text-xs text-[#71717a] leading-relaxed break-words">
              {message}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#e4e4e7] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="adm-btn adm-btn--sm"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`adm-btn adm-btn--sm ${type === "danger" ? "adm-btn--danger-solid" : "adm-btn--primary"}`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <span>{confirmText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
