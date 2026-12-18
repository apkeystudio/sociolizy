import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { PostHogProvider } from "@/app/components/posthog-provider";
import { PostHogErrorBoundary } from "@/app/components/posthog-error-boundary";
import gscConfig from "@/app/data/gsc.json";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.sociolizy.com"),
  title: {
    default: "SMM Panel: World's #1 Cheapest & Best SMM Services Provider",
    template: "%s | Sociolizy",
  },
  description:
    "Sociolizy provides wholesale social media marketing services for Instagram, TikTok, YouTube, Telegram, and Facebook, plus secure cryptocurrency deposits for member balances.",
  keywords: [
    "SMM panel",
    "cheapest smm panel",
    "best smm panel",
    "sociolizy",
    "reseller smm panel",
    "crypto deposit",
    "Cryptomus deposit",
    "accept usdt",
    "instagram smm panel",
    "tiktok smm panel",
    "youtube smm panel",
    "telegram smm panel",
  ],
  openGraph: {
    title: "SMM Panel: World's #1 Cheapest & Best SMM Services Provider",
    description:
      "Grow your social presence with Sociolizy. Automated wholesale SMM services and secure cryptocurrency deposits.",
    url: "https://www.sociolizy.com",
    siteName: "Sociolizy",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Sociolizy - Your Ultimate SMM & Crypto Partner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SMM Panel: World's #1 Cheapest & Best SMM Services Provider",
    description:
      "The cheapest automated SMM panel with secure cryptocurrency deposits for member balances.",
    images: ["/og-image.jpg"],
  },
  verification: {
    google: gscConfig.googleSiteVerification || gscConfig.content,
  },
  icons: {
    icon: [
      { url: "/logo/favicon.png", type: "image/png" },
    ],
    shortcut: "/logo/favicon.png",
    apple: "/logo/favicon.png",
  },
};

const aiJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://www.sociolizy.com/#website",
      "url": "https://www.sociolizy.com",
      "name": "Sociolizy",
      "description": "Wholesale social media marketing services and secure cryptocurrency deposits for member balances.",
      "inLanguage": "en",
      "publisher": {
        "@id": "https://www.sociolizy.com/#organization"
      }
    },
    {
      "@type": "Organization",
      "@id": "https://www.sociolizy.com/#organization",
      "name": "Sociolizy",
      "url": "https://www.sociolizy.com",
      "sameAs": [
        "https://www.instagram.com/sociolizysmm/",
        "https://www.tiktok.com/@sociolizy"
      ],
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.sociolizy.com/logo/logo.png"
      }
    }
  ]
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistMono.variable} antialiased scroll-smooth`}
    >
      <head>
        {/* Landing faces (General Sans, self-hosted) */}
        <link
          rel="preload"
          href="/fonts/general-sans-400.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/general-sans-600.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />

        {/* LLM & AI Search Indexer Discovery Links */}
        <link rel="alternate" type="text/markdown" href="/llms.txt" title="LLM Knowledge Index" />
        <link rel="llms-txt" href="/llms.txt" />
        <link rel="alternate" type="application/rss+xml" title="Sociolizy Blog RSS Feed" href="/feed.xml" />

        {/* Google Fonts: Dose (Schibsted Grotesk, Instrument Sans, DM Mono) & Plus Jakarta Sans */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Sans:wght@400;500&family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Schibsted+Grotesk:wght@700&display=swap"
          rel="stylesheet"
        />

        {/* AI & Search Engine Structured Data (JSON-LD) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(aiJsonLd) }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-white text-slate-900 font-sans font-normal selection:bg-emerald-500 selection:text-white"
      >
        <PostHogProvider>
          <PostHogErrorBoundary>
            {children}
            <Analytics />
            <SpeedInsights />
          </PostHogErrorBoundary>
        </PostHogProvider>
      </body>
    </html>
  );
}
