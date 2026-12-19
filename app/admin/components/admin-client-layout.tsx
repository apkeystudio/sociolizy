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
      <div className="adm-scope min-h-screen w-full bg-white text-[#09090b] antialiased overflow-x-clip">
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
            <main
              className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6"
              id="konten-admin"
            >
              <React.Suspense
                fallback={
                  <div className="space-y-4" role="status">
                    <div className="h-8 w-48 rounded-lg adm-skeleton" />
                    <div className="h-32 w-full rounded-xl adm-skeleton" />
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
