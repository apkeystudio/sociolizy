"use client";

import React, { useState } from "react";
import Link from "next/link";
import LogoutButton from "@/app/components/logout-button";
import AdminNotificationsDropdown from "../components/admin-notifications-dropdown";
import AdminGlobalSearch from "../components/admin-global-search";
import { Menu, ChevronDown, Settings } from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function AdminHeader({ onToggleSidebar }: HeaderProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="adm-topbar sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Left: Mobile Toggle & Search */}
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <button
          onClick={onToggleSidebar}
          aria-label="Buka menu navigasi"
          className="lg:hidden w-8 h-8 rounded-lg border border-[#e4e4e7] bg-white text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#09090b] flex items-center justify-center transition-colors"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Search Input Bar (Global Search with Live Results) */}
        <AdminGlobalSearch />
      </div>

      {/* Right: Actions, Notifications, & Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications Realtime Dropdown */}
        <AdminNotificationsDropdown />

        {/* Profile Avatar / Menu */}
        <div className="relative pl-2 border-l border-[#e4e4e7]">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
            aria-haspopup="menu"
            className="flex items-center gap-2 h-9 pl-1 pr-2 rounded-lg border border-transparent hover:border-[#e4e4e7] hover:bg-[#fafafa] transition-colors"
          >
            <span className="w-7 h-7 rounded-lg bg-[#09090b] text-white flex items-center justify-center text-[10px] font-semibold shrink-0" aria-hidden="true">
              AD
            </span>
            <span className="hidden sm:block text-left leading-tight">
              <span className="block text-xs font-semibold text-[#09090b]">Admin</span>
              <span className="block text-[10px] text-[#71717a]">Super Admin</span>
            </span>
            <ChevronDown className="w-4 h-4 text-[#71717a]" aria-hidden="true" />
          </button>

          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div
              className="absolute right-0 mt-2 w-56 bg-white rounded-lg border border-[#e4e4e7] p-1.5 z-50"
              style={{ boxShadow: "var(--shadow-float)" }}
              role="menu"
            >
              <div className="px-3 py-2 border-b border-[#f0f0f2] mb-1">
                <b className="block text-xs font-semibold text-[#09090b]">Administrator</b>
                <span className="block text-[11px] text-[#71717a]">Akses super admin</span>
              </div>

              <Link
                href="/admin/setting"
                role="menuitem"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-3 h-9 rounded-lg text-xs font-medium text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                <span>Pengaturan sistem</span>
              </Link>

              <LogoutButton className="w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors" showIcon={true}>
                <span>Keluar akun</span>
              </LogoutButton>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
