import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async headers() {
    return [
      {
        source: "/api/mobile/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/_next/static/immutable/media/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/_next/static/media/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/:path*\\.(woff|woff2|ttf|otf|eot)",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/page/show/:slug",
        destination: "/:slug",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/services",
        destination: "/page/service",
      },
      {
        source: "/service",
        destination: "/page/service",
      },
      {
        source: "/privacy",
        destination: "/page/privacy",
      },
      {
        source: "/policy",
        destination: "/page/policy",
      },
      {
        source: "/terms",
        destination: "/page/policy",
      },
      {
        source: "/about-us",
        destination: "/page/about-us",
      },
      {
        source: "/about",
        destination: "/page/about-us",
      },
      {
        source: "/contact-us",
        destination: "/page/contact-us",
      },
      {
        source: "/contact",
        destination: "/page/contact-us",
      },
      {
        source: "/documentasi",
        destination: "/page/doc",
      },
      {
        source: "/dokumentasi",
        destination: "/page/doc",
      },
      {
        source: "/documentation",
        destination: "/page/doc",
      },
      {
        source: "/docs",
        destination: "/page/doc",
      },
      {
        source: "/doc",
        destination: "/page/doc",
      },
    ];
  },
  experimental: {
    agentUpgrade: "security",
    agentFeedback: true,
    serverActions: {
      allowedOrigins: ["*.ngrok-free.app", "*.ngrok.app", "localhost:3000"],
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
