import React from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  Mail,
  Phone,
  Send,
  Share2,
  Globe,
  Clock,
  ShieldCheck,
  Headphones,
  ExternalLink,
} from "lucide-react";
import SiteShell from "@/app/components/site/site-shell";
import { getSiteSetting } from "@/lib/setting";
import ContactForm from "./contact-form";

export const metadata: Metadata = {
  title: {
    absolute: "24/7 SMM Support & Customer Help Desk | Sociolizy",
  },
  description:
    "Get in touch with the Sociolizy support team 24/7 via WhatsApp, Telegram, or ticket for fast assistance with orders, deposit issues, and API setup.",
  alternates: {
    canonical: "/contact-us",
  },
  openGraph: {
    title: "SMM Support & Customer Help Desk | Sociolizy",
    description:
      "Get in touch with the Sociolizy support team 24/7 via WhatsApp, Telegram, or ticket for fast assistance with orders, deposit issues, and API setup.",
    url: "https://www.sociolizy.com/contact-us",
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
    title: "Contact Us - 24/7 SMM Support & Customer Help Desk | Sociolizy",
    description:
      "Get in touch with the Sociolizy support team 24/7 via WhatsApp, Telegram, or ticket for fast assistance with orders, deposit issues, and API setup.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

export default async function ContactUsPage() {
  await connection();
  const setting = await getSiteSetting();

  const siteName = setting.site_name;
  const email = setting.email || "support@sociolizy.com";
  const whatsapp = setting.whatsapp || "+628123456789";
  const telegram = setting.telegram || "sociolizy_support";
  const instagram = setting.instagram || "sociolizy.official";
  const facebook = setting.facebook || "sociolizy";
  const tiktok = setting.tiktok || "sociolizy";

  const cleanWhatsappNumber = whatsapp.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/${cleanWhatsappNumber}`;

  const telegramUrl = telegram.startsWith("http")
    ? telegram
    : `https://t.me/${telegram.replace(/^@/, "")}`;

  const instagramUrl = instagram.startsWith("http")
    ? instagram
    : `https://instagram.com/${instagram.replace(/^@/, "")}`;

  const facebookUrl = facebook.startsWith("http")
    ? facebook
    : `https://facebook.com/${facebook.replace(/^@/, "")}`;

  const tiktokUrl = tiktok.startsWith("http")
    ? tiktok
    : `https://tiktok.com/@${tiktok.replace(/^@/, "")}`;

  const contactChannels = [
    {
      title: "Email Support",
      value: email,
      desc: "For general inquiries, account assistance, and enterprise partnerships.",
      icon: Mail,
      href: `mailto:${email}`,
      actionText: "Send Email",
    },
    {
      title: "WhatsApp Dispatch",
      value: whatsapp,
      desc: "Instant live chat with our operations desk for urgent order questions.",
      icon: Phone,
      href: whatsappUrl,
      actionText: "Chat on WhatsApp",
      external: true,
    },
    {
      title: "Telegram Support",
      value: telegram.startsWith("@") ? telegram : `@${telegram}`,
      desc: "Official announcement channel and direct priority support ticket bot.",
      icon: Send,
      href: telegramUrl,
      actionText: "Open Telegram",
      external: true,
    },
  ];

  const socialChannels = [
    {
      name: "Instagram",
      handle: instagram.startsWith("@") ? instagram : `@${instagram}`,
      href: instagramUrl,
      icon: Share2,
      desc: "Follow us for service updates, discount promotions, and daily tips.",
    },
    {
      name: "Facebook",
      handle: facebook.replace(/^https?:\/\/(www\.)?facebook\.com\//, ""),
      href: facebookUrl,
      icon: Globe,
      desc: "Connect with our global community of digital marketers and resellers.",
    },
    {
      name: "TikTok",
      handle: tiktok.startsWith("@") ? tiktok : `@${tiktok}`,
      href: tiktokUrl,
      icon: Share2,
      desc: "Watch tutorials on how to scale social presence with automated SMM.",
    },
  ];

  return (
    <SiteShell
      hero={
        <section className="pg-head" aria-labelledby="contact-title">
          <div className="container pg-head__in">
            <p className="kicker">
              <Headphones className="ico ico--sm" aria-hidden="true" />
              24/7 Help Desk &amp; Dedicated Support
            </p>

            <h1 id="contact-title">
              Contact <em>{siteName}</em> Support
            </h1>

            <p className="lead">
              Have a question regarding an active order, service specifications,
              or API integration? Connect with our dedicated support
              representatives via any of the direct channels below.
            </p>
          </div>
        </section>
      }
    >
      <div className="pg-body">
        <div className="container flow flow--xl">
          {/* Direct Communication Channels */}
          <section className="pg-section">
            <div className="pg-section__head pg-section__head--split">
              <div className="flow flow--xs">
                <p className="kicker">Direct Response Channels</p>
                <h2 className="pg-sub">Fastest Ways to Connect</h2>
              </div>
              <span className="badge badge--live">
                <span className="dot dot--live" aria-hidden="true" />
                Support Team Online Now
              </span>
            </div>

            <div className="cols">
              {contactChannels.map((channel, idx) => {
                const Icon = channel.icon;
                return (
                  <div key={idx} className="card">
                    <div className="card__body">
                      <span className="mark">
                        <Icon className="ico ico--lg" aria-hidden="true" />
                      </span>

                      <div className="flow flow--xs">
                        <h3 className="card__title">{channel.title}</h3>
                        <p className="muted">{channel.desc}</p>
                      </div>

                      <p className="doc__value">{channel.value}</p>

                      <a
                        href={channel.href}
                        target={channel.external ? "_blank" : undefined}
                        rel={channel.external ? "noopener noreferrer" : undefined}
                        className="btn btn--ink btn--sm"
                      >
                        <span>{channel.actionText}</span>
                        <ExternalLink className="ico ico--sm" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Contact Form & Support SLA */}
          <section className="pg-section">
            <div className="pg-split pg-split--flip">
              <ContactForm />

              <div className="pg-split__aside">
                <div className="card card--quiet">
                  <div className="card__body">
                    <div className="flow flow--sm">
                      <h3 className="card__title">
                        <Clock className="ico ico--sm" aria-hidden="true" />
                        Operating Hours &amp; SLA
                      </h3>
                      <p className="muted">
                        Our automated dispatch engine operates continuously 24
                        hours a day, 7 days a week, 365 days a year without human
                        intervention.
                      </p>
                    </div>

                    <dl className="kv">
                      <div>
                        <dt>Automated Order Engine</dt>
                        <dd className="mono">24/7/365 Active</dd>
                      </div>
                      <div>
                        <dt>WhatsApp &amp; Telegram Chat</dt>
                        <dd>10–15 Mins Avg Response</dd>
                      </div>
                      <div>
                        <dt>Email Help Desk Tickets</dt>
                        <dd>&lt; 2 Hours Response</dd>
                      </div>
                      <div>
                        <dt>Refill &amp; Drop Verification</dt>
                        <dd>Automated every 12h</dd>
                      </div>
                    </dl>

                    <div className="panel panel--accent">
                      <span className="panel__title">
                        <ShieldCheck className="ico ico--sm" aria-hidden="true" />
                        Already a Registered Member?
                      </span>
                      <p>
                        For faster resolution of specific orders, please include
                        your <strong>Order ID</strong> and{" "}
                        <strong>Service ID</strong> from your member dashboard
                        when contacting us.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Social Media Community */}
          <section className="pg-section">
            <div className="pg-section__head">
              <p className="kicker">Social Media Presence</p>
              <h2 className="pg-sub">Follow &amp; Engage With Us</h2>
              <p className="muted">
                Stay updated with service availability notices, platform
                releases, and promotional coupon codes.
              </p>
            </div>

            <div className="cols">
              {socialChannels.map((social, idx) => {
                const Icon = social.icon;
                return (
                  <a
                    key={idx}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card"
                  >
                    <div className="card__body">
                      <div className="filters__row">
                        <span className="mark">
                          <Icon className="ico ico--lg" aria-hidden="true" />
                        </span>
                        <ExternalLink
                          className="ico muted"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flow flow--xs">
                        <h3 className="card__title">{social.name}</h3>
                        <p className="mono flag">{social.handle}</p>
                        <p className="muted">{social.desc}</p>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
