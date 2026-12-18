"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import LogoutButton from "@/app/components/logout-button";
import {
  LayoutDashboard,
  Layers,
  FolderTree,
  PackageCheck,
  Server,
  FileDown,
  Users,
  BarChart3,
  Settings,
  ChevronRight,
  Activity,
  Coins,
  Receipt,
  Sparkles,
  MessageSquare,
  ShoppingCart,
  Wallet,
  ShieldCheck,
  BookOpen,
  LayoutTemplate,
  FileText,
  ScrollText,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const MENU_SECTIONS = [
  {
    title: "DASHBOARD",
    items: [
      {
        name: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "PESANAN",
    items: [
      {
        name: "Riwayat Order",
        href: "/admin/history-order",
        icon: ShoppingCart,
      },
      {
        name: "Deposit",
        href: "/admin/cryptomus/history",
        icon: Receipt,
      },
      {
        name: "Laporan",
        href: "/admin/report",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "LAYANAN",
    items: [
      {
        name: "Platform",
        href: "/admin/platform",
        icon: Layers,
      },
      {
        name: "Kategori",
        href: "/admin/category",
        icon: FolderTree,
      },
      {
        name: "Layanan",
        href: "/admin/service",
        icon: PackageCheck,
      },
      {
        name: "Data Detail",
        href: "/admin/data-detail",
        icon: FileText,
      },
      {
        name: "Import Layanan",
        href: "/admin/import",
        icon: FileDown,
      },
    ],
  },
  {
    title: "KONTEN",
    items: [
      {
        name: "Artikel Blog",
        href: "/admin/blog",
        icon: BookOpen,
      },
      {
        name: "Kategori Blog",
        href: "/admin/blog/category",
        icon: FolderTree,
      },
      {
        name: "Page Builder",
        href: "/admin/page-builder",
        icon: LayoutTemplate,
      },
    ],
  },
  {
    title: "PENGGUNA",
    items: [
      {
        name: "Pengguna",
        href: "/admin/user",
        icon: Users,
      },
      {
        name: "Tiket",
        href: "/admin/ticket",
        icon: MessageSquare,
      },
    ],
  },
  {
    title: "SISTEM",
    items: [
      {
        name: "Provider API",
        href: "/admin/provider",
        icon: Server,
      },
      {
        name: "Server",
        href: "/admin/server",
        icon: Activity,
      },
      {
        name: "Kredensial Gateway",
        href: "/admin/cryptomus/setup",
        icon: Coins,
      },
      {
        name: "Pengaturan",
        href: "/admin/setting",
        icon: Settings,
      },
      {
        name: "Log Trace",
        href: "/admin/log",
        icon: ScrollText,
      },
    ],
  },
];

export default function AdminSidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    const currentPath = pathname?.replace(/\/$/, "") || "";
    const targetHref = href.replace(/\/$/, "");

    // Dashboard hanya aktif ketika benar-benar berada di /admin
    if (targetHref === "/admin") {
      return currentPath === "/admin";
    }

    // Jika path sama persis
    if (currentPath === targetHref) {
      return true;
    }

    // Jika path saat ini adalah sub-rute dari href (misal /admin/blog/article atau /admin/service/create)
    if (currentPath.startsWith(targetHref + "/")) {
      // Pastikan tidak ada menu item lain yang memiliki URL lebih spesifik dan cocok
      // Contoh: saat di /admin/blog/category, "Blog Articles" (/admin/blog) tidak boleh aktif karena "Blog Categories" (/admin/blog/category) lebih spesifik
      const hasMoreSpecificMatch = MENU_SECTIONS.some((section) =>
        section.items.some(
          (otherItem) =>
            otherItem.href !== href &&
            otherItem.href.startsWith(targetHref + "/") &&
            (currentPath === otherItem.href.replace(/\/$/, "") ||
              currentPath.startsWith(otherItem.href.replace(/\/$/, "") + "/"))
        )
      );
      return !hasMoreSpecificMatch;
    }

    return false;
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Navigasi utama admin"
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transform transition-transform duration-200 ease-out shrink-0 lg:sticky lg:top-0 lg:h-screen ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4">
          {/* Brand Logo Header */}
          <div className="flex items-center justify-between px-2 mb-6">
            <Link href="/admin" className="flex items-center gap-3 group" aria-label="Sociolizy admin">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#020617] text-white flex items-center justify-center shadow-md shadow-slate-900/20 group-hover:scale-105 transition-transform">
                <Image
                  src="/favicon.ico"
                  alt=""
                  width={20}
                  height={20}
                  className="w-5 h-5"
                  priority
                />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-[15px] tracking-tight text-slate-900 flex items-center gap-1.5">
                  Sociolizy
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-900">
                    Admin
                  </span>
                </span>
                <p className="text-[11px] text-slate-500">Control Panel</p>
              </div>
            </Link>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-5" aria-label="Menu admin">
            {MENU_SECTIONS.map((section) => (
              <div key={section.title}>
                <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {section.title}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => {
                          if (window.innerWidth < 1024) onClose();
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? "bg-[#09090b] text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer User Info */}
        <div className="p-4 border-t border-slate-100">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#09090b] text-white flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
                SA
              </div>
              <div className="min-w-0 leading-tight">
                <p className="text-xs font-bold text-slate-900 truncate">Super Admin</p>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-600 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Online
                </span>
              </div>
            </div>
            <LogoutButton
              title="Keluar dari panel admin"
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              iconClassName="w-4 h-4"
            />
          </div>
        </div>
      </aside>
    </>
  );
}
