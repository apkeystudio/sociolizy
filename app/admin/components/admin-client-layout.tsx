"use client";

import React, { useState } from "react";
import AdminSidebar from "../layouts/sidebar";
import AdminHeader from "../layouts/header";
import AdminFooter from "../layouts/footer";
import { ToastProvider } from "./toast-context";
import AdminRealtimeNotifier from "./admin-realtime-notifier";
import { UserSession } from "@/lib/auth";

export default function AdminClientLayout({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: UserSession;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ToastProvider>
      <AdminRealtimeNotifier />
      <div className="min-h-screen w-full bg-white text-slate-900 font-sans antialiased overflow-x-clip">
        <div className="flex min-h-screen w-full">
          {/* Sidebar Component */}
          <React.Suspense fallback={null}>
            <AdminSidebar
              isOpen={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />
          </React.Suspense>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Header Component */}
            <AdminHeader onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

            {/* Dynamic Page Content */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6" id="konten-admin">
              <React.Suspense
                fallback={
                  <div className="space-y-4" role="status">
                    <div className="h-8 w-48 rounded-xl bg-slate-100 animate-pulse" />
                    <div className="h-32 w-full rounded-2xl bg-slate-100 animate-pulse" />
                  </div>
                }
              >
                {children}
              </React.Suspense>
            </main>

            {/* Footer Component */}
            <AdminFooter />
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}
