import React from "react";
import Link from "next/link";
import type { Metadata } from "next";

import gscConfig from "@/app/data/gsc.json";
import GoogleTag from "@/app/components/google-tag";
import SlabNav from "@/app/components/landing/slab-nav";
import FeatureStack from "@/app/components/landing/feature-stack";
import PricingTable from "@/app/components/landing/pricing-table";
import CopyButton from "@/app/components/landing/copy-button";
import SlotScript from "@/app/components/landing/slot-script";
import SiteFooter from "@/app/components/site/site-footer";
import "./site.css";

export const metadata: Metadata = {
  title: {
    absolute: "Sociolizy | SMM Panel for Agencies and Resellers",
  },
  description:
    "Sociolizy is an SMM panel for agencies and resellers. Browse social media services for Instagram, TikTok, YouTube, Facebook, Telegram, X, and Spotify, and manage orders through the service catalog and API.",
  alternates: {
    canonical: "https://www.sociolizy.com",
  },
  openGraph: {
    title: "Sociolizy | SMM Panel for Agencies and Resellers",
    description:
      "Sociolizy is an SMM panel for agencies and resellers. Browse social media services and manage orders through the service catalog and API.",
    url: "https://www.sociolizy.com",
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
    title: "Sociolizy | SMM Panel for Agencies and Resellers",
    description:
      "Browse social media services for agencies and resellers, and manage orders through Sociolizy's catalog and API.",
    images: ["/og-image.jpg"],
  },
  verification: {
    google: gscConfig.googleSiteVerification || gscConfig.content,
  },
};

const CATALOG_PLATFORMS = [
  "Instagram",
  "TikTok",
  "YouTube",
  "Facebook",
  "X",
  "Telegram",
  "Spotify",
];

const HERO_FACTS = [
  { label: "Platforms in catalog", value: "7" },
  { label: "Dispatch to provider", value: "< 1s" },
  { label: "API round trip", value: "0.15s" },
  { label: "Order input", value: "Public link" },
];

const CURL_SAMPLE = [
  'curl -X POST https://www.sociolizy.com/api/v1 \\',
  '  -d key="YOUR_API_KEY" \\',
  '  -d action="add" \\',
  '  -d service="1001" \\',
  '  -d link="https://instagram.com/example.studio" \\',
  '  -d quantity="1000"',
].join("\n");

const RESPONSE_SAMPLE = ['{', '  "status": "success",', '  "order": 4821', "}"].join(
  "\n"
);

const homeFaqs = [
  {
    question: "What is Sociolizy?",
    answer:
      "Sociolizy is an SMM panel where agencies and resellers can browse social media services and manage orders through a dashboard or API.",
  },
  {
    question: "Which social platforms have services in the catalog?",
    answer:
      "The catalog includes services for Instagram, TikTok, YouTube, Facebook, Twitter/X, Telegram, and Spotify. Availability can vary by service.",
  },
  {
    question: "How do I place an order?",
    answer:
      "Create an account, add funds, choose a service, and submit the public profile or post link with the requested quantity. You can track the order from your dashboard.",
  },
  {
    question: "Does Sociolizy need my social media password?",
    answer:
      "No. Sociolizy's ordering flow uses a public profile or post link and does not ask for your social media password.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: homeFaqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: answer,
    },
  })),
};

const STAMP = `/* Hallmark · shape: Feature Stack · genre: modern-minimal · theme: Coral (deal 1/3, seed buat-dan-admin-dashboard-549d·f81ec06d·2026-12-18·r0) · job: sign up · draw: d5f028
 * hero: Banner · nav: slab · footer: statement · imagery: product sample in four slots, built in CSS (hero, work-1, work-2, work-3) · signature: the order ledger as a cotton sheet on the felt desk, its one settled status pressed in coral
 * axes: light/grotesk-sans/warm · posture: restrained · contrast: pass · fold: pass · v2.0.0 */
/* Hallmark · hero-review: subagent · fix · 5 findings · 5 resolved */
/* Hallmark · ui-pass: kicker rhythm, hero proof row, catalog strip, copyable code, sheet close band */`;

export default function HomePage() {
  return (
    <div className="site">
      <style dangerouslySetInnerHTML={{ __html: STAMP }} />
      <GoogleTag />
      <SlotScript />

      <a className="skip" href="#main">
        Skip to content
      </a>

      <SlabNav />

      <main id="main">
        {/* Hero: the ledger on the felt desk */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero__grid">
            <div className="hero__text">
              <p className="kicker">SMM panel for agencies and resellers</p>
              <h1 id="hero-title">
                Sell social growth from <em>one desk.</em>
              </h1>
              <p className="lead">
                Order from one balance, by dashboard or API, and keep every
                client order on the same ledger.
              </p>
              <div className="hero__actions">
                <Link href="/auth/register" className="btn btn--ink">
                  Create free account
                </Link>
                <Link href="/services" className="link">
                  See the service catalog
                </Link>
              </div>
              <dl className="proof">
                {HERO_FACTS.map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <figure
              className="hero__slot"
              data-slot="hero"
              data-alt="Panel order ledger: sample orders with one completed status pressed in coral"
            >
              <figcaption className="visually-hidden">
                Sample Sociolizy panel ledger: five orders, a $24.80 balance and
                a new order action.
              </figcaption>
              <div className="sheet sheet--ledger" aria-hidden="true">
                <div className="ui">
                  <div className="ui__bar">
                    <span className="ui__mark">Sociolizy</span>
                    <span className="groove ui__tabs">
                      <span className="is-on">Orders</span>
                      <span>Deposits</span>
                    </span>
                    <span className="ui__bal">
                      <small>Balance</small>
                      <b className="fig">$24.80</b>
                    </span>
                  </div>

                  <div className="ledger">
                    <div className="ledger__head">
                      <span>Order</span>
                      <span>Service</span>
                      <span>Qty</span>
                      <span>Status</span>
                    </div>
                    <div className="ledger__row">
                      <span className="fig">#S-2481</span>
                      <span>Instagram · Followers</span>
                      <span className="fig r">2,500</span>
                      <span>
                        <em className="pressed">Completed</em>
                      </span>
                    </div>
                    <div className="ledger__row">
                      <span className="fig">#S-2480</span>
                      <span>TikTok · Likes</span>
                      <span className="fig r">1,000</span>
                      <span>
                        <em className="status">Processing</em>
                      </span>
                    </div>
                    <div className="ledger__row">
                      <span className="fig">#S-2479</span>
                      <span>YouTube · Views</span>
                      <span className="fig r">5,000</span>
                      <span>
                        <em className="status">Pending</em>
                      </span>
                    </div>
                    <div className="ledger__row">
                      <span className="fig">#S-2478</span>
                      <span>Spotify · Plays</span>
                      <span className="fig r">4,000</span>
                      <span>
                        <em className="status status--plain">Queued</em>
                      </span>
                    </div>
                    <div className="ledger__row">
                      <span className="fig">#S-2477</span>
                      <span>Facebook · Page Likes</span>
                      <span className="fig r">1,500</span>
                      <span>
                        <em className="status">Processing</em>
                      </span>
                    </div>
                  </div>

                  <div className="ui__foot">
                    <span className="ui__client">
                      Agency workspace · 24/7 dispatch
                    </span>
                    <span className="ui__btn">New order</span>
                  </div>
                </div>
              </div>
            </figure>
          </div>
        </section>

        {/* Catalog strip: which platforms the panel covers */}
        <section className="plats" aria-labelledby="plats-title">
          <div className="container plats__in">
            <h2 id="plats-title" className="plats__label">
              Catalog covers
            </h2>
            <ul className="plats__list">
              {CATALOG_PLATFORMS.map((platform) => (
                <li key={platform}>{platform}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* The panel in three screens */}
        <FeatureStack />

        {/* Integration: the same catalog over the API */}
        <section className="api" aria-labelledby="api-title">
          <div className="container api__grid">
            <div className="api__text">
              <p className="kicker kicker--board">API</p>
              <h2 id="api-title">Wire the same catalog into your panel.</h2>
              <p className="lead">
                One REST endpoint accepts the order, checks its status, and
                returns your balance, so your own storefront can run on the same
                stock.
              </p>
              <dl className="facts">
                <div>
                  <dt>Endpoint</dt>
                  <dd className="fig">POST /api/v1</dd>
                </div>
                <div>
                  <dt>Actions</dt>
                  <dd>add, status, balance, services</dd>
                </div>
                <div>
                  <dt>Response</dt>
                  <dd>0.15s average round trip</dd>
                </div>
              </dl>
              <Link href="/documentasi" className="link link--board">
                Read the API documentation
              </Link>
            </div>

            <figure className="api__code">
              <figcaption className="code__label">
                <b>Place an order</b>
                <span className="code__tools">
                  <span className="fig">curl</span>
                  <CopyButton value={CURL_SAMPLE} label="Copy" />
                </span>
              </figcaption>
              <pre className="code__block">
                <code>{CURL_SAMPLE}</code>
              </pre>
              <div className="code__label">
                <b>Response</b>
                <span className="code__tools">
                  <span className="fig">200 OK</span>
                  <CopyButton value={RESPONSE_SAMPLE} label="Copy" />
                </span>
              </div>
              <pre className="code__block">
                <code>{RESPONSE_SAMPLE}</code>
              </pre>
            </figure>
          </div>
        </section>

        {/* Pricing: platform switch over a rate table */}
        <section className="pricing" id="pricing" aria-labelledby="pricing-title">
          <div className="container">
            <div className="pricing__head">
              <div className="pricing__title">
                <p className="kicker">Rates</p>
                <h2 id="pricing-title">Rates per thousand, on the table.</h2>
              </div>
              <div className="pricing__meta">
                <p className="lead">
                  Switch platform to compare the common charges resellers order
                  most.
                </p>
              </div>
            </div>

            <PricingTable />

            <div className="pricing__note">
              <p>Sample rows. Live rates show after sign-in.</p>
              <Link href="/services" className="link">
                See live catalog
              </Link>
            </div>
          </div>
        </section>

        {/* Questions as rows */}
        <section className="faq" aria-labelledby="faq-title">
          <div className="container faq__grid">
            <div className="faq__head">
              <p className="kicker">Questions</p>
              <h2 id="faq-title">Questions, answered straight.</h2>
            </div>

            <div className="faq__list">
              {homeFaqs.map((faq) => (
                <details key={faq.question} className="faq__row">
                  <summary>
                    <h3>{faq.question}</h3>
                    <span className="faq__mark" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <div className="faq__body">
                    <p>{faq.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Close band: the hero's action again, on a fresh sheet */}
        <section className="close" aria-labelledby="close-title">
          <div className="container">
            <div className="close__in">
              <div className="close__text">
                <h2 id="close-title">Open the desk, place the first order.</h2>
                <p>
                  Create a free account and keep every client order on one
                  ledger.
                </p>
              </div>
              <div className="close__actions">
                <Link href="/auth/register" className="btn btn--ink">
                  Create free account
                </Link>
                <Link href="/documentasi" className="link">
                  Read the API documentation
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Statement footer */}
      <SiteFooter />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </div>
  );
}
