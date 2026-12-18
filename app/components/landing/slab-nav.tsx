"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Service", href: "/services" },
  { label: "API", href: "/documentasi" },
];

type SlabNavProps = {
  /** When set, the user is logged in and this links to their dashboard. */
  dashboardHref?: string | null;
};

export default function SlabNav({ dashboardHref: dashboardHrefProp }: SlabNavProps) {
  const [open, setOpen] = useState(false);
  const [sessionHref, setSessionHref] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (dashboardHrefProp) return;
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated) return;
        const level = data?.user?.level;
        setSessionHref(level === "Admin" ? "/admin" : "/member");
      })
      .catch(() => {
        /* keep logged-out state */
      });
    return () => {
      active = false;
    };
  }, [dashboardHrefProp]);

  const dashboardHref = dashboardHrefProp ?? sessionHref;
  const isLoggedIn = Boolean(dashboardHref);

  return (
    <header className="slab">
      <div className="container slab__in">
        <Link href="/" className="brand" aria-label="Sociolizy home">
          <Image
            src="/logo-light.png"
            alt="Sociolizy"
            width={140}
            height={52}
            className="brand__logo"
            priority
          />
        </Link>

        <nav className="slab__nav" aria-label="Primary">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="slab__link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="slab__actions">
          {isLoggedIn ? (
            <Link href={dashboardHref!} className="btn btn--board btn--sm">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/auth/login" className="slab__link slab__signin">
                Sign in
              </Link>
              <Link href="/auth/register" className="btn btn--board btn--sm">
                Create account
              </Link>
            </>
          )}
          <button
            ref={toggleRef}
            type="button"
            className="slab__toggle"
            aria-expanded={open}
            aria-controls="slab-panel"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {open ? (
        <nav id="slab-panel" className="slab__panel" aria-label="Mobile">
          <div className="container slab__panel-in">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="slab__panel-link"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {isLoggedIn ? (
              <Link
                href={dashboardHref!}
                className="slab__panel-link slab__panel-link--cta"
                onClick={() => setOpen(false)}
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="slab__panel-link"
                  onClick={() => setOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  className="slab__panel-link slab__panel-link--cta"
                  onClick={() => setOpen(false)}
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
