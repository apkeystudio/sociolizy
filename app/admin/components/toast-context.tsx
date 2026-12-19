"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextValue {
  showToast: (title: string, message?: string, type?: ToastType, duration?: number) => void;
  toast: {
    success: (title: string, message?: string) => void;
    error: (title: string, message?: string) => void;
    warning: (title: string, message?: string) => void;
    info: (title: string, message?: string) => void;
    setFlash: (title: string, message?: string, type?: ToastType) => void;
  };
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const FLASH_STORAGE_KEY = "master_smm_admin_flash_toast";

const TOAST_COLORS: Record<ToastType, string> = {
  success: "#10b981",
  info: "#09090b",
  warning: "#f59e0b",
  error: "#e11d48",
};

function ToastIcon({ type }: { type: ToastType }) {
  const cls = "w-4 h-4";
  if (type === "success") return <CheckCircle2 className={cls} aria-hidden="true" />;
  if (type === "error") return <AlertCircle className={cls} aria-hidden="true" />;
  if (type === "warning") return <AlertTriangle className={cls} aria-hidden="true" />;
  return <Info className={cls} aria-hidden="true" />;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const recentToastsRef = React.useRef<Map<string, number>>(new Map());

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message?: string, type: ToastType = "info", duration = 4500) => {
      // Deduplicate identical toasts fired within 2000ms
      const cleanTitle = (title || "").trim().toLowerCase();
      const cleanMsg = (message || "").trim().toLowerCase();
      const dedupeKey = `${type}:${cleanTitle}:${cleanMsg.slice(0, 50)}`;
      const now = Date.now();

      const lastTimestamp = recentToastsRef.current.get(dedupeKey);
      if (lastTimestamp && now - lastTimestamp < 2000) {
        return;
      }
      recentToastsRef.current.set(dedupeKey, now);

      if (recentToastsRef.current.size > 100) {
        recentToastsRef.current.clear();
      }

      const id = `${now}-${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastItem = { id, title, message, type, duration };

      setToasts((prev) => {
        if (prev.some((t) => t.title === title && t.message === message)) {
          return prev;
        }
        return [...prev, newToast];
      });

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const setFlash = useCallback(
    (title: string, message?: string, type: ToastType = "success") => {
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(
            FLASH_STORAGE_KEY,
            JSON.stringify({ title, message, type, timestamp: Date.now() })
          );
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    []
  );

  // Check for any flash toasts on mount or page load
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const stored = sessionStorage.getItem(FLASH_STORAGE_KEY);
      if (stored) {
        sessionStorage.removeItem(FLASH_STORAGE_KEY);
        const parsed = JSON.parse(stored);
        if (Date.now() - (parsed.timestamp || 0) < 10000) {
          showToast(parsed.title, parsed.message, parsed.type || "success");
        }
      }
    } catch {
      // Ignore parse errors
    }
  }, [showToast]);

  const toastHelpers = useMemo(
    () => ({
      success: (title: string, message?: string) => showToast(title, message, "success"),
      error: (title: string, message?: string) => showToast(title, message, "error"),
      warning: (title: string, message?: string) => showToast(title, message, "warning"),
      info: (title: string, message?: string) => showToast(title, message, "info"),
      setFlash,
    }),
    [showToast, setFlash]
  );

  const contextValue = useMemo(
    () => ({ showToast, toast: toastHelpers, removeToast }),
    [showToast, toastHelpers, removeToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Floating Toast Container — NusaPanel bottom-right stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((item) => {
          const accent = TOAST_COLORS[item.type] || TOAST_COLORS.info;
          return (
            <div key={item.id} role="status" className="adm-toast-item w-full">
              <div className="p-3.5 flex items-start gap-2.5">
                <span style={{ color: accent, marginTop: 1 }} className="shrink-0">
                  <ToastIcon type={item.type} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#09090b] leading-snug">
                    {item.title}
                  </div>
                  {item.message && (
                    <div className="text-[11px] text-[#71717a] mt-0.5 leading-snug break-words">
                      {item.message}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removeToast(item.id)}
                  className="-mt-1 -mr-1 p-1 rounded-md text-[#71717a] hover:text-[#09090b] hover:bg-[#f4f4f5] transition-colors cursor-pointer"
                  title="Tutup notifikasi"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-0.5 bg-[#f4f4f5]">
                <div
                  className="adm-toast-bar"
                  style={{
                    background: accent,
                    animationDuration: `${Math.max(1, (item.duration || 4500) / 1000)}s`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
