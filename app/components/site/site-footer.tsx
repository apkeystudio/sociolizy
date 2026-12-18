import React from "react";
import Link from "next/link";

const FOOT_LINKS = [
  { label: "Services", href: "/services" },
  { label: "Documentation", href: "/documentasi" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/page/about-us" },
  { label: "Contact", href: "/page/contact-us" },
  { label: "Privacy", href: "/page/privacy" },
  { label: "Policy", href: "/page/policy" },
  { label: "Sign in", href: "/auth/login" },
  { label: "Create account", href: "/auth/register" },
];

export default function SiteFooter() {
  return (
    <footer className="foot" aria-label="Site footer">
      <div className="container">
        <p className="foot__line">
          One desk for every client&apos;s social growth.
        </p>
        <div className="foot__row">
          <nav className="foot__links" aria-label="Footer">
            {FOOT_LINKS.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="foot__legal">© 2026 Sociolizy</p>
        </div>
      </div>
    </footer>
  );
}
