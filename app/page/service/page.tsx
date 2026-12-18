import React from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import SiteShell from "@/app/components/site/site-shell";
import { prisma } from "@/lib/prisma";
import ServiceListView, { PublicServiceItem } from "./service-list-view";

export const metadata: Metadata = {
  title: {
    absolute: "SMM Services List & Real-Time Wholesale Pricing | Sociolizy",
  },
  description:
    "Explore 1,000+ automated SMM services for Instagram, TikTok, YouTube, Telegram & Facebook. Compare lowest rates per 1,000, speed, and refill guarantees.",
  alternates: {
    canonical: "/services",
  },
  openGraph: {
    title: "SMM Services List & Real-Time Wholesale Pricing | Sociolizy",
    description:
      "Explore 1,000+ automated SMM services for Instagram, TikTok, YouTube, Telegram & Facebook. Compare lowest rates per 1,000, speed, and refill guarantees.",
    url: "https://www.sociolizy.com/services",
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
    title: "SMM Services List & Real-Time Wholesale Pricing | Sociolizy",
    description:
      "Explore 1,000+ automated SMM services for Instagram, TikTok, YouTube, Telegram & Facebook.",
    images: ["/og-image.jpg"],
  },
};

export const instant = false;

async function getServices(): Promise<PublicServiceItem[]> {
  try {
    const rows = await prisma.service.findMany({
      select: {
        id: true,
        uuid: true,
        service_id: true,
        service_name: true,
        slug: true,
        min: true,
        max: true,
        desc: true,
        rate_sale: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            icon: true,
            platform: {
              select: {
                id: true,
                name: true,
                slug: true,
                icon: true,
              },
            },
          },
        },
      },
      orderBy: { id: "asc" },
    });

    return rows.map((s) => ({
      ...s,
      rate_sale: Number(s.rate_sale || 0),
    }));
  } catch (error) {
    console.error("Error fetching services for public page:", error);
    return [];
  }
}

export default async function ServicesPage() {
  await connection();
  const services = await getServices();

  return (
    <SiteShell>
      <div className="pg-body">
        <div className="container">
          <ServiceListView initialServices={services} />
        </div>
      </div>
    </SiteShell>
  );
}
