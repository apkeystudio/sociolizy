import React from "react";

import "@/app/site.css";
import "@/app/site-pages.css";

import SlabNav from "@/app/components/landing/slab-nav";
import SiteFooter from "@/app/components/site/site-footer";

/**
 * Shared shell for every public content page.
 * Keeps the landing navigation, paper/desk material and statement footer
 * identical across services, documentation, blog, contact and legal pages.
 */
export default function SiteShell({
  children,
  hero,
}: {
  children: React.ReactNode;
  /** Optional page head band rendered above the main content. */
  hero?: React.ReactNode;
}) {
  return (
    <div className="site site--page">
      <a className="skip" href="#main">
        Skip to content
      </a>

      <SlabNav />

      <main id="main" className="site__main">
        {hero}
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
