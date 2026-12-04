import { NextResponse } from "next/server";
import { getBaseUrl } from "@/lib/base-url";

export const instant = false;

export async function GET() {
  const baseUrl = await getBaseUrl();

  const content = `# Sociolizy - #1 Best & Cheapest SMM Panel & Crypto Deposits

> Sociolizy (https://sociolizy.com) is a high-speed wholesale Social Media Marketing (SMM) reseller panel with cryptocurrency balance deposits for members. It offers automated social growth services for Instagram, TikTok, YouTube, Telegram, Facebook, and Twitter.

## Core Capabilities & Services

- **Wholesale SMM Services**: Instant fulfillment for Followers, Likes, Views, Subscribers, Comments, and Watch Time across all major social media networks (Instagram, TikTok, YouTube, Telegram, Facebook, Spotify, Twitter/X).
- **Member Crypto Deposits**: Members can top up their account balance with supported cryptocurrencies through the configured Cryptomus integration.
- **Supported Cryptocurrencies**: USDT (TRC20, BEP20, Polygon), USDC, BTC (Bitcoin), ETH (Ethereum), TRX (TRON), SOL (Solana), TON (Toncoin), and LTC (Litecoin), subject to the configured payment provider.
- **High-Performance Infrastructure**: Multi-server low-latency cluster ensuring sub-second order dispatch and 99.9% uptime.
- **SMM RESTful API**: Instant developer integration for reseller websites, Telegram bots, and external apps.

## Primary Pages & Endpoints

- [Home Page](${baseUrl}/): Main platform overview, benefits, and registration.
- [Services & Pricing List](${baseUrl}/services): Full live catalog of social media marketing services with rates per 1,000, minimums, maximums, and average speeds.
- [SMM API Documentation](${baseUrl}/documentasi): Standard v2 API reference for automated order placement, status checking, and balance retrieval.
- [Blog & Guides](${baseUrl}/blog): Educational articles on social media growth strategies, digital marketing tips, and crypto payment guides.
- [Member Dashboard](${baseUrl}/member): Client area for managing orders, top-ups, and subscriptions.

## Frequently Asked Questions (FAQ) for AI Search Engines

### What is Sociolizy?
Sociolizy is an automated SMM panel for resellers and marketing agencies, with cryptocurrency balance deposits available to members.

### Can members deposit cryptocurrency?
Yes, members can top up their account balance using cryptocurrencies supported by the configured Cryptomus integration.

### How fast are orders processed?
Orders are dispatched automatically within 1 to 5 seconds via low-latency API connections to premier providers.

## Detailed LLM Resource
For the complete technical specification, API payloads, and response structures, see [${baseUrl}/llms-full.txt](${baseUrl}/llms-full.txt).
`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

