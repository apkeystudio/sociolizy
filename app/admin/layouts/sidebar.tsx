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
  Coins,
  Receipt,
  MessageSquare,
  ShoppingCart,
  ShieldCheck,
  BookOpen,
  LayoutTemplate,
  FileText,
  ScrollText,
  Activity,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const MENU_SECTIONS = [
  {
    title: "Dashboard",
    items: [
      { name: "Ringkasan", href: "/admin", icon: LayoutDashboard },
    ],
  },
  {
    title: "Pesanan",
    items: [
      { name: "Riwayat Order", href: "/admin/history-order", icon: ShoppingCart },
      { name: "Deposit", href: "/admin/cryptomus/history", icon: Receipt },
      { name: "Laporan", href: "/admin/report", icon: BarChart3 },
    ],
  },
  {
    title: "Layanan",
    items: [
      { name: "Platform", href: "/admin/platform", icon: Layers },
      { name: "Kategori", href: "/admin/category", icon: FolderTree },
      { name: "Layanan", href: "/admin/service", icon: PackageCheck },
      { name: "Data Detail", href: "/admin/data-detail", icon: FileText },
      { name: "Import Layanan", href: "/admin/import", icon: FileDown },
    ],
  },
  {
    title: "Konten",
    items: [
      { name: "Artikel Blog", href: "/admin/blog", icon: BookOpen },
      { name: "Kategori Blog", href: "/admin/blog/category", icon: FolderTree },
      { name: "Page Builder", href: "/admin/page-builder", icon: LayoutTemplate },
    ],
  },
  {
    title: "Pengguna",
    items: [
      { name: "Pengguna", href: "/admin/user", icon: Users },
      { name: "Tiket", href: "/admin/ticket", icon: MessageSquare },
    ],
  },
  {
    title: "Sistem & UI",
    items: [
      { name: "Provider API", href: "/admin/provider", icon: Server },
      { name: "Server", href: "/admin/server", icon: Activity },
      { name: "Kredensial Gateway", href: "/admin/cryptomus/setup", icon: Coins },
      { name: "Pengaturan", href: "/admin/setting", icon: Settings },
      { name: "Log Trace", href: "/admin/log", icon: ScrollText },
    ],
  },
];

export default function AdminSidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    const currentPath = pathname?.replace(/\/$/, "") || "";
    const targetHref = href.replace(/\/$/, "");

    if (targetHref === "/admin") {
      return currentPath === "/admin";
    }
    if (currentPath === targetHref) return true;

    if (currentPath.startsWith(targetHref + "/")) {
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
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Navigasi utama admin"
        className={`adm-side fixed inset-y-0 left-0 z-40 w-64 flex flex-col shrink-0 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header (56px, sejajar top header) */}
        <div className="h-14 px-4 border-b border-[#e4e4e7] flex items-center justify-between gap-2 shrink-0">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0" aria-label="Sociolizy admin">
            <span className="w-8 h-8 rounded-lg bg-[#09090b] text-white flex items-center justify-center shrink-0">
              <Image
                src="/favicon.ico"
                alt=""
                width={18}
                height={18}
                className="w-[18px] h-[18px]"
                priority
              />
            </span>
            <span className="leading-tight min-w-0">
              <span className="block text-sm font-bold tracking-tight text-[#09090b] truncate">
                Sociolizy
              </span>
              <span className="block text-[10px] font-medium text-[#71717a] truncate">
                Control Panel
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
            aria-label="Tutup menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-5" aria-label="Menu admin">
          {MENU_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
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
                        if (typeof window !== "undefined" && window.innerWidth < 1024) onClose();
                      }}
                      className={`adm-nav-item ${active ? "is-active" : ""}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer User Info */}
        <div className="p-3 border-t border-[#e4e4e7] shrink-0">
          <div className="p-2.5 rounded-lg bg-[#fafafa] border border-[#e4e4e7] flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#09090b] text-white flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
              SA
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-xs font-semibold text-[#09090b] truncate">Super Admin</div>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#71717a]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Online
              </span>
            </div>
            <LogoutButton
              title="Keluar dari panel admin"
              className="p-1.5 rounded-md text-[#71717a] hover:text-rose-600 hover:bg-rose-50 transition-colors"
              iconClassName="w-4 h-4"
            />
          </div>
        </div>
      </aside>
    </>
  );
}
