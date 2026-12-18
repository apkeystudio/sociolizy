import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ShieldCheck,
  FileText,
  AlertTriangle,
  Mail,
  Clock,
  HelpCircle,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { getSiteSetting } from "@/lib/setting";

export const metadata: Metadata = {
  title: {
    absolute: "Terms of Service, Refund Policy & Refill Rules | Sociolizy",
  },
  description:
    "Review Sociolizy terms of service, automated fulfillment rules, instant balance refund conditions, refill guarantees, and reseller partner guidelines.",
  alternates: {
    canonical: "/policy",
  },
  openGraph: {
    title: "Terms of Service, Refund Policy & Refill Rules | Sociolizy",
    description:
      "Review Sociolizy terms of service, automated fulfillment rules, instant balance refund conditions, refill guarantees, and reseller partner guidelines.",
    url: "https://www.sociolizy.com/policy",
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
    title: "Terms of Service, Refund Policy & Refill Rules | Sociolizy",
    description:
      "Review Sociolizy terms of service, automated fulfillment rules, instant balance refund conditions, refill guarantees, and reseller partner guidelines.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

export default async function PolicyPage() {
  await connection();
  const setting = await getSiteSetting();
  const siteName = setting.site_name;
  const email = setting.email || "[REDACTED_PII_EMAIL]";

  const sections = [
    { id: "general-terms", title: "1. General Overview & Agreement" },
    { id: "account-membership", title: "2. Account & Free Membership" },
    { id: "service-delivery", title: "3. Service Delivery & Order Processing" },
    { id: "prohibited-content", title: "4. Prohibited Content & Behavior" },
    { id: "refund-policy", title: "5. Refund & Balance Policy" },
    { id: "refill-guarantee", title: "6. Refill & Drop Protection" },
    { id: "payments-deposits", title: "7. Payments & Billing" },
    { id: "api-resellers", title: "8. API & Reseller Terms" },
    { id: "limitation-liability", title: "9. Disclaimer & Limitation of Liability" },
    { id: "account-termination", title: "10. Account Suspension & Termination" },
    { id: "contact-support", title: "11. Contact & Dispute Resolution" },
  ];

  return (
    <SiteShell
      hero={
        <section className="pg-head" aria-labelledby="policy-title">
          <div className="container pg-head__in">
            <p className="kicker">
              <FileText className="ico ico--sm" aria-hidden="true" />
              Terms of Service &amp; Usage Policy
            </p>

            <h1 id="policy-title">
              Service Policy &amp; Terms
            </h1>

            <p className="lead">
              Please read these terms carefully before placing orders or
              utilizing services on <strong>{siteName}</strong>. By registering an
              account or making any purchase, you agree to comply with all
              policies outlined herein.
            </p>

            <div className="pg-meta">
              <span>
                <Clock className="ico ico--sm" aria-hidden="true" />
                Effective Date: October 2026
              </span>
              <span>
                <ShieldCheck className="ico ico--sm" aria-hidden="true" />
                100% Free Membership
              </span>
              <Link href="/page/privacy">View Privacy Policy</Link>
            </div>
          </div>
        </section>
      }
    >
      <div className="pg-body">
        <div className="container">
          <div className="pg-split">
            {/* Table of Contents Sticky Sidebar (Desktop) */}
            <aside className="pg-split__aside" aria-label="Policy navigation">
              <div className="card card--quiet">
                <div className="card__body">
                  <div className="toc">
                    <p className="toc__label">
                      <FileText className="ico ico--sm" aria-hidden="true" />
                      Policy Navigation
                    </p>
                    <nav className="toc__nav">
                      {sections.map((section) => (
                        <a key={section.id} href={`#${section.id}`}>
                          {section.title}
                        </a>
                      ))}
                    </nav>

                    <div className="toc__foot">
                      <span>Questions regarding our policy?</span>
                      <a href={`mailto:${email}`}>
                        <Mail className="ico ico--sm" aria-hidden="true" />
                        {email}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Policy Body */}
            <article className="legal">
              {/* Security Callout */}
              <div className="panel panel--warn">
                <span className="panel__title">
                  <AlertTriangle className="ico ico--sm" aria-hidden="true" />
                  Authenticity &amp; Anti-Scam Warning:
                </span>
                <p>
                  Registration on {siteName} is <strong>100% free</strong>. Do not
                  contact or pay people who claim to sell you membership for{" "}
                  {siteName}! Any individual offering paid access to this platform
                  is committing unauthorized fraud.
                </p>
              </div>

              {/* Section 1 */}
              <section id="general-terms" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">1</span>
                  <span>GENERAL OVERVIEW &amp; AGREEMENT</span>
                </h2>
                <p className="legal__lead">Binding Legal Relationship</p>
                <p className="muted">
                  By accessing, browsing, or utilizing the services of{" "}
                  <strong>{siteName}</strong>, you agree to be bound by these
                  Terms of Service. If you do not agree with any part of these
                  terms, you must discontinue your use of our platform
                  immediately.
                </p>

                <div className="panel">
                  <p>
                    <strong>Platform Independence Disclaimer:</strong> {siteName}{" "}
                    is an independent social media marketing service provider. We
                    are not officially affiliated with, endorsed by, or partnered
                    with Instagram, Meta, TikTok, ByteDance, YouTube, Google, X
                    (Twitter), Telegram, Spotify, or any other social media
                    corporation.
                  </p>
                  <p>
                    All trademarks, logos, and brand names displayed on this
                    platform remain the sole property of their respective
                    trademark holders.
                  </p>
                </div>
              </section>

              {/* Section 2 */}
              <section id="account-membership" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">2</span>
                  <span>ACCOUNT &amp; FREE MEMBERSHIP</span>
                </h2>
                <p className="legal__lead">
                  Eligibility &amp; Security Requirements
                </p>

                <div className="flow flow--sm">
                  <div className="panel">
                    <h3 className="panel__title">
                      a) Free Membership Guarantee:
                    </h3>
                    <p>
                      {siteName} never requires subscription fees, membership
                      fees, or upfront access payments. Account creation is free
                      forever. Users only pay for the specific order services they
                      deposit funds for.
                    </p>
                  </div>
                  <div className="panel">
                    <h3 className="panel__title">b) Age &amp; Capacity:</h3>
                    <p>
                      You must be at least 18 years old or possess legal
                      parental/guardian consent in your jurisdiction to register
                      an account and purchase marketing services.
                    </p>
                  </div>
                  <div className="panel">
                    <h3 className="panel__title">
                      c) Account Confidentiality:
                    </h3>
                    <p>
                      You are solely responsible for safeguarding your login
                      credentials. {siteName} is not liable for unauthorized
                      access resulting from compromised passwords on the
                      user&apos;s end.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 3 */}
              <section id="service-delivery" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">3</span>
                  <span>SERVICE DELIVERY &amp; ORDER PROCESSING</span>
                </h2>
                <p className="legal__lead">
                  Automated Engine &amp; Order Conditions
                </p>
                <p className="muted">
                  {siteName} operates a fully automated server routing cluster.
                  Once an order is confirmed, our engine transmits it to the
                  corresponding server within seconds.
                </p>

                <div className="panel">
                  <ul className="ticks">
                    <li>
                      <strong>Public Profile Requirement:</strong> All social
                      media accounts, posts, videos, or links submitted must be
                      set to <strong>PUBLIC</strong> before placing an order and
                      must remain public until the order status reads
                      &quot;Completed&quot;.
                    </li>
                    <li>
                      <strong>No Username / Link Modifications:</strong> Do not
                      change your account username, handle, or link while an order
                      is in progress. Doing so interrupts delivery tracking and
                      will forfeit eligibility for refunds or refills.
                    </li>
                    <li>
                      <strong>Concurrent Orders:</strong> Do not place two orders
                      simultaneously for the exact same link on different services
                      before the first order completes. Overlapping counts
                      interfere with start count counters and may lead to delivery
                      loss.
                    </li>
                    <li>
                      <strong>Zero Password Requirement:</strong> We will never
                      ask for your social media account password. If anyone
                      claiming to represent {siteName} asks for your password,
                      report it immediately to our support.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Section 4 */}
              <section id="prohibited-content" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">4</span>
                  <span>PROHIBITED CONTENT &amp; BEHAVIOR</span>
                </h2>
                <p className="legal__lead flag">Strict Prohibitions</p>
                <p className="muted">
                  We maintain zero tolerance for illicit or harmful content. You
                  may not use {siteName} services for:
                </p>

                <div className="panel panel--flag">
                  <ul className="dots">
                    {[
                      "Adult content, pornography, or sexually explicit material",
                      "Hate speech, harassment, defamation, or threats of violence",
                      "Phishing links, malware distribution, or financial scams",
                      "Terrorist organizations or illicit arms trafficking promotion",
                      "Political election manipulation or malicious misinformation",
                      "Impersonation intended to defraud or damage third parties",
                    ].map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <p className="muted">
                  Orders violating these guidelines will be cancelled immediately
                  without refund, and associated accounts will be permanently
                  banned.
                </p>
              </section>

              {/* Section 5 */}
              <section id="refund-policy" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">5</span>
                  <span>REFUND &amp; BALANCE POLICY</span>
                </h2>
                <p className="legal__lead">Clear &amp; Fair Financial Rules</p>
                <p className="muted">
                  Due to the immediate digital dispatch of social media marketing
                  services, the following refund rules apply:
                </p>

                <div className="flow flow--sm">
                  <div className="panel">
                    <h3 className="panel__title">Automatic System Refunds:</h3>
                    <p>
                      If an order cannot be completed due to a server error or
                      platform restriction, the system will automatically cancel
                      or partial the order and refund the unfulfilled credits back
                      to your {siteName} balance instantly.
                    </p>
                  </div>

                  <div className="panel">
                    <h3 className="panel__title">Balance Usability:</h3>
                    <p>
                      Deposited funds are designated for service orders on{" "}
                      {siteName}. Once deposited and credited, balance funds
                      cannot be refunded to external bank accounts, credit cards,
                      or crypto wallets unless explicitly authorized by billing
                      management.
                    </p>
                  </div>

                  <div className="panel panel--flag">
                    <h3 className="panel__title">
                      Dispute &amp; Chargeback Warning:
                    </h3>
                    <p>
                      Filing an unauthorized chargeback or dispute via PayPal,
                      Stripe, credit card issuers, or crypto gateways without
                      contacting our support first will result in immediate and
                      permanent account termination, forfeiture of remaining
                      balance, and permanent blacklisting of associated IP
                      addresses and domains.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 6 */}
              <section id="refill-guarantee" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">6</span>
                  <span>REFILL &amp; DROP PROTECTION</span>
                </h2>
                <p className="legal__lead">
                  Guarantees &amp; Social Platform Algorithm Updates
                </p>
                <p className="muted">
                  Social media platforms periodically perform global routine
                  cleanups and algorithm adjustments. This may occasionally cause
                  follower or view drops across all market providers.
                </p>

                <div className="panel">
                  <ul className="ticks">
                    <li>
                      <strong>Services with Refill:</strong> Services marked with
                      &quot;Refill&quot; (e.g. 30 Days Refill, 60 Days Refill)
                      include free top-up coverage if the count drops below the
                      initial starting quantity + ordered amount during the
                      warranty window.
                    </li>
                    <li>
                      <strong>How to Trigger Refill:</strong> If your order
                      qualifies, click the automated &quot;Refill&quot; button in
                      your order history dashboard, or submit a support ticket
                      referencing your Order ID.
                    </li>
                    <li>
                      <strong>No-Refill Services:</strong> Services explicitly
                      designated as &quot;No Refill&quot; are provided at
                      ultra-cheap budget pricing and do not include drop
                      compensation after completion.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Section 7 */}
              <section id="payments-deposits" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">7</span>
                  <span>PAYMENTS &amp; BILLING</span>
                </h2>
                <p className="legal__lead">
                  Secure Deposits &amp; Transparent Currency
                </p>
                <p className="muted">
                  {siteName} supports multiple verified deposit gateways. All
                  deposit transactions are secured with 256-bit SSL encryption.
                </p>

                <div className="panel">
                  <ul className="ticks">
                    <li>
                      You certify that you are the lawful authorized cardholder or
                      account owner for all payment methods utilized on{" "}
                      {siteName}.
                    </li>
                    <li>
                      Deposit credits are assigned automatically upon confirmation
                      from the corresponding payment processing gateway.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Section 8 */}
              <section id="api-resellers" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">8</span>
                  <span>API &amp; RESELLER TERMS</span>
                </h2>
                <p className="legal__lead">
                  Wholesale Connectivity &amp; Reseller Responsibilities
                </p>
                <p className="muted">
                  {siteName} provides high-performance REST APIs allowing
                  resellers to connect external panels and automate order
                  placement.
                </p>

                <div className="panel">
                  <p>
                    <strong>Reseller End-Client Responsibility:</strong> Resellers
                    are exclusively responsible for customer support, pricing, and
                    communication with their end users. {siteName} maintains
                    direct legal relationships solely with the registered account
                    holder.
                  </p>
                  <p>
                    <strong>API Fair Usage:</strong> Automated API keys must not
                    be used to launch denial-of-service attempts, spam endpoints
                    with malformed requests, or abuse service catalogs. Rate
                    limiting is enforced to ensure 99.9% uptime for all global
                    users.
                  </p>
                </div>
              </section>

              {/* Section 9 */}
              <section id="limitation-liability" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">9</span>
                  <span>DISCLAIMER &amp; LIMITATION OF LIABILITY</span>
                </h2>
                <p className="legal__lead">
                  As-Is Delivery &amp; Operational Boundaries
                </p>

                <div className="panel">
                  <p>
                    {siteName} services are provided on an &quot;AS IS&quot; and
                    &quot;AS AVAILABLE&quot; basis without warranties of any kind,
                    either express or implied, including fitness for a particular
                    marketing goal or commercial gain.
                  </p>
                  <p>
                    In no event shall {siteName}, its operators, or technical
                    infrastructure partners be liable for any direct, indirect,
                    incidental, punitive, or consequential damages resulting from
                    social media platform account restrictions, bans, suspension
                    of monetization, or algorithmic demotions enacted by
                    third-party social networks.
                  </p>
                  <p>
                    You choose to utilize promotional services at your own
                    discretion and business evaluation.
                  </p>
                </div>
              </section>

              {/* Section 10 */}
              <section id="account-termination" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">10</span>
                  <span>ACCOUNT SUSPENSION &amp; TERMINATION</span>
                </h2>
                <p className="legal__lead flag">Grounds for Action</p>
                <p className="muted">
                  {siteName} reserves the right to suspend, terminate, or restrict
                  any account without prior notice in the event of:
                </p>

                <div className="panel">
                  <ul className="dots">
                    <li>
                      Attempting to defraud the platform or exploit software
                      vulnerabilities
                    </li>
                    <li>
                      Initiating chargebacks, payment reversals, or dispute claims
                    </li>
                    <li>
                      Harassment, threats, or abusive language towards support
                      personnel
                    </li>
                    <li>
                      Submitting fraudulent, scam, or prohibited content links
                    </li>
                    <li>
                      Reselling memberships or impersonating {siteName} management
                    </li>
                  </ul>
                </div>
              </section>

              {/* Section 11 */}
              <section id="contact-support" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">11</span>
                  <span>CONTACT &amp; DISPUTE RESOLUTION</span>
                </h2>
                <p className="legal__lead">Dedicated Support Channels</p>
                <p className="muted">
                  If you encounter any order discrepancies, service delays, or
                  have policy inquiries, please open a support ticket through your
                  dashboard or contact our official channels:
                </p>

                <div className="cols">
                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Mail className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">
                        General Inquiries &amp; Policy
                      </h3>
                      <p className="muted">
                        Official administrative contact
                      </p>
                      <a href={`mailto:${email}`} className="flag mono">
                        {email}
                      </a>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <HelpCircle className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">
                        Customer &amp; Order Support
                      </h3>
                      <p className="muted">
                        Order queries, refills, and support tickets
                      </p>
                      <Link href="/page/contact-us" className="flag">
                        Contact Support Desk
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            </article>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
