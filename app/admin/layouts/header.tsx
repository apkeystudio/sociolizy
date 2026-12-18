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
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Left: Mobile Toggle & Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={onToggleSidebar}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Search Input Bar (Global Search with Live Results) */}
        <AdminGlobalSearch />
      </div>

      {/* Right: Actions, Notifications, & Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Notifications Realtime Dropdown */}
        <AdminNotificationsDropdown />

        {/* Profile Avatar / Menu */}
        <div className="relative pl-2.5 ml-1 border-l border-slate-200">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 rounded-xl p-1 hover:bg-slate-100 transition-colors"
          >
            <span className="w-9 h-9 rounded-xl bg-[#09090b] text-white flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
              AD
            </span>
            <span className="hidden sm:block text-left leading-tight">
              <span className="block text-xs font-bold text-slate-900">Admin</span>
              <span className="block text-[11px] text-slate-500">Super Admin</span>
            </span>
            <ChevronDown className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </button>

          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50 p-1.5" role="menu">
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <b className="block text-xs font-bold text-slate-900">Administrator</b>
                <span className="block text-[11px] text-slate-500">Akses super admin</span>
              </div>

              <Link
                href="/admin/setting"
                role="menuitem"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                <span>Pengaturan sistem</span>
              </Link>

              <LogoutButton className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors" showIcon={true}>
                <span>Keluar akun</span>
              </LogoutButton>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
