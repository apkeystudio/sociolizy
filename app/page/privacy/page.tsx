import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ShieldCheck,
  Lock,
  FileText,
  Mail,
  AlertTriangle,
  Server,
  Clock,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { getSiteSetting } from "@/lib/setting";

export const metadata: Metadata = {
  title: {
    absolute: "Privacy Policy & 256-Bit SSL Data Protection | Sociolizy",
  },
  description:
    "Discover how Sociolizy safeguards your personal data, protects transaction credentials with SSL encryption, and never asks for social media account passwords.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy & 256-Bit SSL Data Protection | Sociolizy",
    description:
      "Discover how Sociolizy safeguards your personal data, protects transaction credentials with SSL encryption, and never asks for social media account passwords.",
    url: "https://www.sociolizy.com/privacy",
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
    title: "Privacy Policy & 256-Bit SSL Data Protection | Sociolizy",
    description:
      "Discover how Sociolizy safeguards your personal data, protects transaction credentials with SSL encryption, and never asks for social media account passwords.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

export default async function PrivacyPolicyPage() {
  await connection();
  const setting = await getSiteSetting();
  const siteName = setting.site_name;
  const email = setting.email || "[REDACTED_PII_EMAIL]";

  const sections = [
    { id: "info-we-collect", title: "1. Information We Collect" },
    { id: "how-we-use", title: "2. How We Use Your Information" },
    { id: "cookies-tracking", title: "3. Cookies & Tracking Technologies" },
    { id: "data-sharing", title: "4. Data Sharing & Third Parties" },
    { id: "data-security", title: "5. Data Protection & Security" },
    { id: "your-rights", title: "6. Your Rights Over Your Data" },
    { id: "order-data", title: "7. Order Data & Social Accounts" },
    { id: "external-links", title: "8. External Links" },
    { id: "policy-changes", title: "9. Changes to This Policy" },
    { id: "consent", title: "10. Consent" },
    { id: "contact-us", title: "11. Contact Us" },
  ];

  return (
    <SiteShell
      hero={
        <section className="pg-head" aria-labelledby="privacy-title">
          <div className="container pg-head__in">
            <p className="kicker">
              <ShieldCheck className="ico ico--sm" aria-hidden="true" />
              Official Legal Documentation
            </p>

            <h1 id="privacy-title">Privacy Policy</h1>

            <p className="lead">
              At <strong>{siteName}</strong>, your privacy is not an afterthought;
              it is a core part of how we operate. This Privacy Policy explains
              exactly what data we collect, why we collect it, how we protect it,
              and what rights you have over it.
            </p>

            <div className="pg-meta">
              <span>
                <Clock className="ico ico--sm" aria-hidden="true" />
                Last Updated: October 2026
              </span>
              <span>
                <Lock className="ico ico--sm" aria-hidden="true" />
                SSL 256-Bit Protection
              </span>
              <span>Contact: {email}</span>
            </div>
          </div>
        </section>
      }
    >
      <div className="pg-body">
        <div className="container">
          <div className="pg-split">
            {/* Table of Contents Sticky Sidebar (Desktop) */}
            <aside className="pg-split__aside" aria-label="Table of contents">
              <div className="card card--quiet">
                <div className="card__body">
                  <div className="toc">
                    <p className="toc__label">
                      <FileText className="ico ico--sm" aria-hidden="true" />
                      Table of Contents
                    </p>
                    <nav className="toc__nav">
                      {sections.map((section) => (
                        <a key={section.id} href={`#${section.id}`}>
                          {section.title}
                        </a>
                      ))}
                    </nav>

                    <div className="toc__foot">
                      <span>Need help or account deletion?</span>
                      <a href={`mailto:${email}`}>
                        <Mail className="ico ico--sm" aria-hidden="true" />
                        {email}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Privacy Policy Main Body */}
            <article className="legal">
              {/* Overview Intro Banner */}
              <div className="panel panel--accent">
                <p>
                  By accessing and using our website and services, you agree to
                  the practices described in this policy. If you have any
                  questions or require clarification about how your data is
                  handled, our dedicated privacy team is always reachable at{" "}
                  <a href={`mailto:${email}`}>{email}</a>.
                </p>
              </div>

              {/* Section 1 */}
              <section id="info-we-collect" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">1</span>
                  <span>INFORMATION WE COLLECT</span>
                </h2>
                <p className="legal__lead">
                  What Data Do We Gather and Why?
                </p>
                <p className="muted">
                  To provide our automated social media marketing services and
                  maintain your account, we may collect the following types of
                  information:
                </p>

                <div className="cols">
                  {/* a) Personal Information */}
                  <div className="card">
                    <div className="card__body">
                      <h3 className="card__title">a) Personal Information</h3>
                      <p className="muted">
                        When you register an account, place an order, or contact
                        us:
                      </p>
                      <ul className="dots">
                        <li>Full name</li>
                        <li>Email address</li>
                        <li>
                          Username (for social media accounts used in orders)
                        </li>
                        <li>
                          Payment transaction details (amount, payment method
                          used)
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* b) Technical & Usage Data */}
                  <div className="card">
                    <div className="card__body">
                      <h3 className="card__title">
                        b) Technical &amp; Usage Data
                      </h3>
                      <p className="muted">
                        Automatically collected technical information when you
                        visit:
                      </p>
                      <ul className="dots">
                        <li>IP address and approximate location</li>
                        <li>Browser type and version</li>
                        <li>Device type and operating system</li>
                        <li>
                          Pages visited, time spent, and clickstream data
                        </li>
                        <li>Referral source (how you found us)</li>
                      </ul>
                    </div>
                  </div>

                  {/* c) Order & Service Data */}
                  <div className="card">
                    <div className="card__body">
                      <h3 className="card__title">
                        c) Order &amp; Service Data
                      </h3>
                      <p className="muted">
                        Collected when you submit orders through our platform:
                      </p>
                      <ul className="dots">
                        <li>
                          Social media account usernames or public URLs provided
                          for service delivery
                        </li>
                        <li>
                          Order history, quantities, and service preferences
                        </li>
                        <li>
                          Communication history with our support team
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 2 */}
              <section id="how-we-use" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">2</span>
                  <span>HOW WE USE YOUR INFORMATION</span>
                </h2>
                <p className="legal__lead">
                  The Purpose Behind Every Data Point We Collect
                </p>
                <p className="muted">
                  We use the information we collect solely for legitimate
                  business purposes. Specifically, your data helps us:
                </p>

                <ul className="ticks">
                  {[
                    `Create and manage your ${siteName} account securely`,
                    "Process and deliver the social media services you have ordered",
                    "Communicate with you regarding your orders, balance, or support tickets",
                    "Send important service updates, announcements, or policy revisions",
                    "Improve our website performance, user experience, and service offerings",
                    "Detect and prevent fraudulent activity, abuse, or unauthorized access",
                    "Comply with legal and regulatory obligations where strictly required",
                  ].map((purpose, index) => (
                    <li key={index}>{purpose}</li>
                  ))}
                </ul>

                <div className="panel panel--accent">
                  <p>
                    <strong>Our Commitment:</strong> We do not use your data for
                    any purpose not listed above without your explicit prior
                    consent.
                  </p>
                </div>
              </section>

              {/* Section 3 */}
              <section id="cookies-tracking" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">3</span>
                  <span>COOKIES &amp; TRACKING TECHNOLOGIES</span>
                </h2>
                <p className="legal__lead">
                  How We Use Cookies and Analytics Tools
                </p>
                <p className="muted">
                  Sociolizy uses cookies and similar tracking technologies to
                  enhance your browsing experience and understand how visitors
                  interact with our platform.
                </p>

                <div className="panel">
                  <span className="panel__title">What Are Cookies?</span>
                  <p>
                    Cookies are small text files stored on your device by your
                    web browser. They help us recognise returning visitors,
                    remember your preferences, and improve site performance.
                    Cookies do not contain sensitive personal information such as
                    passwords or payment card details.
                  </p>
                </div>

                {/* Cookies Table */}
                <div className="table-wrap">
                  <table className="dtable">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Purpose</th>
                        <th>Can Be Disabled?</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="t-key">Essential Cookies</td>
                        <td>
                          Keep your session active; required for secure login,
                          dashboard navigation, and order processing.
                        </td>
                        <td className="flag">
                          No — Required for site function
                        </td>
                      </tr>
                      <tr>
                        <td className="t-key">Analytics Cookies</td>
                        <td>
                          Google Analytics: tracks aggregated page visits, bounce
                          rate, and user behavior to continuously improve our
                          service.
                        </td>
                        <td>Yes — via browser settings</td>
                      </tr>
                      <tr>
                        <td className="t-key">Marketing Cookies</td>
                        <td>
                          Facebook Pixel (used occasionally): measures the
                          effectiveness of promotional campaigns and advertising
                          reach.
                        </td>
                        <td>Yes — via browser settings</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="muted">
                  You may disable non-essential cookies through your browser
                  settings at any time. Please note that disabling certain
                  cookies may limit some functionality of our website.
                </p>
              </section>

              {/* Section 4 */}
              <section id="data-sharing" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">4</span>
                  <span>DATA SHARING &amp; THIRD PARTIES</span>
                </h2>
                <p className="legal__lead">
                  We Do Not Sell Your Data — Ever
                </p>
                <p className="muted">
                  {siteName} does <strong>not sell, rent, trade, or share</strong>{" "}
                  your personal information with third parties for their own
                  marketing or commercial purposes. Full stop.
                </p>

                <div className="flow flow--sm">
                  <div className="panel">
                    <span className="panel__title">Analytics Providers:</span>
                    <p>
                      Google Analytics receives anonymized usage data to help us
                      understand site performance. This data cannot be used to
                      identify you personally.
                    </p>
                  </div>
                  <div className="panel">
                    <span className="panel__title">Advertising Tools:</span>
                    <p>
                      Facebook Pixel may receive anonymized behavioral data
                      occasionally used to measure ad effectiveness. No personal
                      identifying information is passed.
                    </p>
                  </div>
                  <div className="panel">
                    <span className="panel__title">Legal Requirements:</span>
                    <p>
                      If required by law, court order, or government authority,
                      we may disclose certain data strictly to comply with legal
                      obligations.
                    </p>
                  </div>
                </div>

                <p className="muted">
                  All third-party tools we use (Google, Meta/Facebook) maintain
                  their own privacy policies, which we encourage you to review.
                </p>
              </section>

              {/* Section 5 */}
              <section id="data-security" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">5</span>
                  <span>DATA PROTECTION &amp; SECURITY</span>
                </h2>
                <p className="legal__lead">
                  How We Keep Your Information Safe
                </p>
                <p className="muted">
                  We take the security of your personal data seriously. Our
                  platform and internal processes are designed with multiple
                  layers of defense:
                </p>

                <div className="cols">
                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Server className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">Encrypted Data Storage</h3>
                      <p className="muted">
                        All sensitive user data is stored on secure, encrypted
                        servers with strictly restricted access protocols.
                      </p>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Lock className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">Access Controls</h3>
                      <p className="muted">
                        Only authorized team members can access user account
                        records, and only when necessary to resolve support
                        inquiries.
                      </p>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <ShieldCheck className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">SSL (HTTPS) Encryption</h3>
                      <p className="muted">
                        All data transmitted between your web browser and our
                        website is encrypted using industry-standard SSL
                        technology.
                      </p>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Clock className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">Regular Security Reviews</h3>
                      <p className="muted">
                        We periodically review our infrastructure, patches, and
                        practices to proactively address emerging cybersecurity
                        threats.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="panel">
                  <p>
                    <em>Disclaimer:</em> While we implement industry-standard
                    security measures, no method of transmission or electronic
                    storage over the internet is 100% infallible. We cannot
                    provide an absolute guarantee of security, but we commit to
                    protecting your information with every reasonable measure
                    available.
                  </p>
                </div>
              </section>

              {/* Section 6 */}
              <section id="your-rights" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">6</span>
                  <span>YOUR RIGHTS OVER YOUR DATA</span>
                </h2>
                <p className="legal__lead">You Are in Control</p>
                <p className="muted">
                  As a valued user of {siteName}, you have the following rights
                  regarding your personal information:
                </p>

                <div className="flow flow--sm">
                  {[
                    {
                      right: "Right to Access",
                      desc: "You may request a copy of the personal data we hold about you at any time.",
                    },
                    {
                      right: "Right to Correction",
                      desc: "If any information we hold is inaccurate or incomplete, you have the right to request an immediate correction.",
                    },
                    {
                      right: "Right to Deletion",
                      desc: "You may request that we delete your personal data from our systems, subject to legal retention requirements.",
                    },
                    {
                      right: "Right to Opt-Out",
                      desc: "You can disable non-essential cookies (Analytics, Marketing) through your browser settings at any time.",
                    },
                    {
                      right: "Right to Data Portability",
                      desc: "Upon request, we can provide your data in a structured, commonly used digital format.",
                    },
                  ].map((item, idx) => (
                    <div key={idx} className="legal__item">
                      <b>{item.right}</b>
                      <span>{item.desc}</span>
                    </div>
                  ))}
                </div>

                <p className="muted">
                  To exercise any of these rights, please email us directly at{" "}
                  <a href={`mailto:${email}`}>{email}</a>. We will respond to all
                  verified requests within a reasonable timeframe.
                </p>
              </section>

              {/* Section 7 */}
              <section id="order-data" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">7</span>
                  <span>ORDER DATA &amp; SOCIAL MEDIA ACCOUNTS</span>
                </h2>
                <p className="legal__lead">
                  How We Handle the Accounts You Submit
                </p>
                <p className="muted">
                  When you place an order, you provide social media account
                  usernames or public URLs required for service delivery. Here is
                  how we handle this data:
                </p>

                <div className="panel">
                  <ul className="ticks">
                    <li>
                      We use your account information{" "}
                      <strong>solely to fulfill the specific order</strong> you
                      have submitted.
                    </li>
                    <li>
                      <strong>
                        We do NOT access, log into, or store your social media
                        passwords
                      </strong>{" "}
                      at any point. Our service never requires private
                      credentials.
                    </li>
                    <li>
                      Order data is retained in our secure system strictly for
                      account history, order tracking, and customer support.
                    </li>
                    <li>
                      We never share your social media account details or targets
                      with external third parties.
                    </li>
                  </ul>
                </div>

                <div className="panel panel--warn">
                  <span className="panel__title">
                    <AlertTriangle className="ico ico--sm" aria-hidden="true" />
                    Important Notice:
                  </span>
                  <p>
                    Please ensure that all account information and links you
                    provide are accurate and public before placing an order.
                    Orders placed with incorrect or private links may not qualify
                    for refunds.
                  </p>
                </div>
              </section>

              {/* Section 8 */}
              <section id="external-links" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">8</span>
                  <span>EXTERNAL LINKS</span>
                </h2>
                <p className="legal__lead">Links to Third-Party Websites</p>
                <p className="muted">
                  Our website may contain links to external websites, social
                  media platforms, or partner resources. These links are provided
                  for your convenience and do not signify our endorsement of
                  those sites.
                </p>
                <p className="muted">
                  {siteName} is not responsible for the privacy practices,
                  content, or security of any external websites. We strongly
                  recommend reviewing the privacy policy of any third-party site
                  before sharing personal information.
                </p>
              </section>

              {/* Section 9 */}
              <section id="policy-changes" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">9</span>
                  <span>CHANGES TO THIS PRIVACY POLICY</span>
                </h2>
                <p className="legal__lead">Keeping You Informed of Updates</p>
                <p className="muted">
                  {siteName} may update this Privacy Policy from time to time to
                  reflect changes in our operational practices, technological
                  improvements, legal requirements, or other operational factors.
                </p>

                <div className="panel">
                  <p>When significant changes occur, we will:</p>
                  <ul className="dots">
                    <li>
                      Update the &apos;Last Updated&apos; date at the top of this
                      documentation page.
                    </li>
                    <li>
                      Post a prominent notice on our website or notify registered
                      users via email where appropriate.
                    </li>
                  </ul>
                </div>

                <p className="muted">
                  We encourage you to review this Privacy Policy periodically to
                  stay informed about how we safeguard your data. Continued use
                  of our services after changes are posted constitutes acceptance
                  of the updated policy.
                </p>
              </section>

              {/* Section 10 */}
              <section id="consent" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">10</span>
                  <span>CONSENT</span>
                </h2>
                <p className="legal__lead">Your Agreement to This Policy</p>
                <p className="muted">
                  By accessing and using the {siteName} website and automated
                  services, you acknowledge that you have read, understood, and
                  agreed to this Privacy Policy and our Terms of Service.
                </p>
                <p className="muted">
                  If you do not agree with any part of this policy, please
                  discontinue your use of our platform immediately and contact us
                  at <a href={`mailto:${email}`}>{email}</a> to request complete
                  account deletion.
                </p>
              </section>

              {/* Section 11 */}
              <section id="contact-us" className="legal__sec">
                <h2 className="legal__title">
                  <span className="legal__num">11</span>
                  <span>CONTACT US</span>
                </h2>
                <p className="legal__lead">Questions? We Are Here to Help.</p>
                <p className="muted">
                  If you have any questions, concerns, or requests related to this
                  Privacy Policy or how your personal data is handled, please
                  reach out to us:
                </p>

                <div className="cols">
                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Mail className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">Primary Privacy Email</h3>
                      <p className="muted">
                        For general privacy and policy inquiries
                      </p>
                      <a href={`mailto:${email}`} className="flag mono">
                        {email}
                      </a>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card__body">
                      <span className="mark">
                        <ShieldCheck className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <h3 className="card__title">Customer Support Desk</h3>
                      <p className="muted">
                        For data access, correction, or order support
                      </p>
                      <Link href="/page/contact-us" className="flag">
                        Contact Support Team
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
