import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ShieldCheck,
  Globe2,
  TrendingUp,
  Cpu,
  Clock,
  ArrowRight,
  Server,
  Layers,
  Sparkles,
  Zap,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { getSiteSetting } from "@/lib/setting";

export const metadata: Metadata = {
  title: {
    absolute: "High-Performance SMM Infrastructure | Sociolizy",
  },
  description:
    "Learn about Sociolizy, the leading automated SMM platform providing high-speed order fulfillment, wholesale rates, and enterprise-grade API connectivity.",
  alternates: {
    canonical: "/about-us",
  },
  openGraph: {
    title: "About Us - High-Performance SMM Infrastructure | Sociolizy",
    description:
      "Learn about Sociolizy, the leading automated SMM platform providing high-speed order fulfillment, wholesale rates, and enterprise-grade API connectivity.",
    url: "https://www.sociolizy.com/about-us",
    siteName: "Sociolizy",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Sociolizy - Your Ultimate SMM Partner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us - High-Performance SMM Infrastructure | Sociolizy",
    description:
      "Learn about Sociolizy, the leading automated SMM platform providing high-speed order fulfillment, wholesale rates, and enterprise-grade API connectivity.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

export default async function AboutUsPage() {
  await connection();
  const setting = await getSiteSetting();
  const siteName = setting.site_name;

  const stats = [
    { label: "Orders Delivered", value: "10M+", subtext: "Automated fulfillment" },
    { label: "Platform Uptime", value: "99.98%", subtext: "SLA enterprise grade" },
    { label: "Average Dispatch", value: "< 2 Mins", subtext: "Real-time processing" },
    { label: "Global Coverage", value: "20+ Countries", subtext: "Resellers & agencies" },
  ];

  const pillars = [
    {
      icon: Cpu,
      title: "Direct API Infrastructure",
      desc: "Our high-throughput routing engine connects directly to tier-1 server clusters, eliminating middlemen and providing sub-second order dispatch.",
    },
    {
      icon: ShieldCheck,
      title: "Safety & Privacy First",
      desc: "We never request passwords or private account access. All deliveries use organic algorithms complying with standard web privacy and SSL encryption.",
    },
    {
      icon: TrendingUp,
      title: "Lowest Per-1,000 Rates",
      desc: "Transparent wholesale rates curated specifically for agencies, influencers, and reseller platforms maximizing their return on investment.",
    },
    {
      icon: Layers,
      title: "Auto-Refill & Drop Protection",
      desc: "Integrated refill triggers detect retention drops automatically and replenish orders within guarantee periods with a single click.",
    },
    {
      icon: Server,
      title: "Multi-Region Distributed Nodes",
      desc: "Edge architecture deployed across Singapore, US, and Europe ensures zero downtime, low latency, and continuous 24/7 operation.",
    },
    {
      icon: Clock,
      title: "24/7 Dedicated Support",
      desc: "Real humans backed by responsive ticketing, WhatsApp, and Telegram dispatch ready to resolve order inquiries at any hour.",
    },
  ];

  const milestones = [
    {
      step: "01",
      title: "Select Service & Tier",
      description: "Browse thousands of verified services across Instagram, TikTok, YouTube, Telegram, and more with clear pricing and limits.",
    },
    {
      step: "02",
      title: "Submit Public Link",
      description: "Simply provide your public username or post URL. No passwords, credentials, or sensitive permissions are ever requested.",
    },
    {
      step: "03",
      title: "Automated Dispatch",
      description: "Our distributed queue schedules and begins dispatch within minutes, backed by high-speed provider nodes.",
    },
    {
      step: "04",
      title: "Live Order Tracking",
      description: "Track progress live from your member dashboard with start counts, remaining balance, and automated refill triggers.",
    },
  ];

  return (
    <SiteShell
      hero={
        <section className="pg-head" aria-labelledby="about-title">
          <div className="container pg-head__in">
            <p className="kicker">
              <Sparkles className="ico ico--sm" aria-hidden="true" />
              About {siteName}
            </p>

            <h1 id="about-title">
              Building the Next-Generation{" "}
              <em>Social Media Growth Engine</em>
            </h1>

            <p className="lead">
              {siteName} is an enterprise-grade SMM automation platform
              engineered for digital agencies, resellers, content creators, and
              businesses seeking transparent pricing, reliable speeds, and direct
              API connectivity.
            </p>

            <div className="pg-head__actions">
              <Link href="/services" className="btn btn--ink">
                <span>Explore Services Catalog</span>
                <ArrowRight className="ico ico--sm" aria-hidden="true" />
              </Link>
              <Link href="/page/contact-us" className="link">
                <span>Contact Support</span>
              </Link>
            </div>

            {/* Stats Counter */}
            <div className="stats">
              {stats.map((stat, idx) => (
                <div key={idx} className="stats__item">
                  <span className="stats__value">{stat.value}</span>
                  <span className="stats__label">{stat.label}</span>
                  <span className="stats__sub">{stat.subtext}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      }
    >
      <div className="pg-body">
        <div className="container flow flow--xl">
          {/* Mission & Vision Section */}
          <section className="pg-section">
            <div className="cols cols--wide">
              <div className="card">
                <div className="card__body">
                  <span className="mark">
                    <Zap className="ico ico--lg" aria-hidden="true" />
                  </span>
                  <h2 className="card__title">Our Mission</h2>
                  <p className="muted">
                    To democratize social media acceleration by providing
                    reliable, real-time marketing services at wholesale prices.
                    We bridge the gap between complex provider APIs and end users
                    through intuitive dashboards, automated fulfillment, and 24/7
                    technical stability.
                  </p>
                </div>
              </div>

              <div className="card">
                <div className="card__body">
                  <span className="mark">
                    <Globe2 className="ico ico--lg" aria-hidden="true" />
                  </span>
                  <h2 className="card__title">Our Vision</h2>
                  <p className="muted">
                    To be the world’s most trusted social media services backbone.
                    Whether you are an aspiring creator launching your brand or a
                    high-volume agency fulfilling millions of orders monthly,{" "}
                    {siteName} delivers the infrastructure you can rely on without
                    fail.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Core Pillars */}
          <section className="pg-section">
            <div className="pg-section__head">
              <p className="kicker">Why Partner With Us</p>
              <h2 className="pg-title">
                Engineered for Speed, Reliability &amp; Scale
              </h2>
              <p className="muted">
                We continually optimize our architecture to guarantee rapid
                delivery, high retention, and zero order friction.
              </p>
            </div>

            <div className="cols">
              {pillars.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <div key={idx} className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Icon className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">{pillar.title}</h3>
                      <p className="muted">{pillar.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* How it Works */}
          <section className="pg-section">
            <div className="pg-section__head">
              <p className="kicker">Simple &amp; Seamless Process</p>
              <h2 className="pg-title">
                How Our Fulfillment Pipeline Operates
              </h2>
              <p className="muted">
                From order submission to completed delivery in four
                straightforward steps.
              </p>
            </div>

            <div className="cols">
              {milestones.map((item, idx) => (
                <div key={idx} className="card card--quiet">
                  <div className="card__body">
                    <span className="step">{item.step}</span>
                    <h3 className="card__title">{item.title}</h3>
                    <p className="muted">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Developer API Section */}
          <section className="pg-section">
            <div className="card">
              <div className="card__body">
                <div className="flow flow--md">
                  <p className="kicker">Developer &amp; Reseller Ready</p>
                  <h2 className="pg-sub">
                    Integrate Our SMM API Into Your Web Application
                  </h2>
                  <p className="muted">
                    Connect your existing website, Telegram bot, or custom
                    storefront directly with our JSON REST API. Automate order
                    creation, check real-time balances, and monitor service
                    statuses in milliseconds.
                  </p>

                  <ul className="ticks">
                    <li>Standard SMM v2 JSON format</li>
                    <li>Sub-second response time</li>
                    <li>Instant balance callbacks</li>
                  </ul>
                </div>

                <div className="row">
                  <Link href="/auth/register" className="btn btn--ink">
                    Create Free Account
                  </Link>
                  <Link href="/services" className="link">
                    <span>View Services</span>
                    <ArrowRight className="ico ico--sm" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
