"use client";

import React, { useState } from "react";

type Row = { charge: string; covers: string; price: string };

const PLATFORMS: Array<{ id: string; label: string; rows: Row[] }> = [
  {
    id: "instagram",
    label: "Instagram",
    rows: [
      { charge: "Followers", covers: "Public profile · refill cover", price: "$0.42" },
      { charge: "Likes", covers: "Post or reel URL · max 10k", price: "$0.09" },
      { charge: "Views", covers: "Reel or video URL · fast start", price: "$0.04" },
    ],
  },
  {
    id: "tiktok",
    label: "TikTok",
    rows: [
      { charge: "Followers", covers: "Public profile · gradual pace", price: "$0.68" },
      { charge: "Likes", covers: "Video URL · no password", price: "$0.11" },
      { charge: "Views", covers: "Video URL · up to 1M", price: "$0.03" },
    ],
  },
  {
    id: "youtube",
    label: "YouTube",
    rows: [
      { charge: "Views", covers: "Watch or Shorts URL · retention", price: "$0.55" },
      { charge: "Likes", covers: "Video URL · refill cover", price: "$0.24" },
      { charge: "Watch time", covers: "Video URL · drip by hour", price: "$2.10" },
    ],
  },
  {
    id: "spotify",
    label: "Spotify",
    rows: [
      { charge: "Plays", covers: "Track URL · gradual pace", price: "$0.38" },
      { charge: "Listeners", covers: "Artist profile · monthly pace", price: "$1.20" },
      { charge: "Followers", covers: "Artist profile · public only", price: "$0.74" },
    ],
  },
];

export default function PricingTable() {
  const [active, setActive] = useState(PLATFORMS[0].id);
  const platform = PLATFORMS.find((item) => item.id === active) ?? PLATFORMS[0];

  return (
    <div className="pricing__table">
      <div className="pricing__switch-wrap">
        <div className="groove pricing__switch" role="group" aria-label="Choose a platform">
          {PLATFORMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="groove__opt"
              aria-pressed={active === item.id}
              onClick={() => setActive(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <p className="visually-hidden" role="status">
        Showing sample rates per 1,000 for {platform.label}
      </p>

      <table className="price-table">
        <caption className="visually-hidden">
          Sample service rows and rates per 1,000 for {platform.label}
        </caption>
        <thead>
          <tr>
            <th scope="col">Charge</th>
            <th scope="col">Covers</th>
            <th scope="col" className="c-price">
              Rate / 1,000
            </th>
          </tr>
        </thead>
        <tbody>
          {platform.rows.map((row) => (
            <tr key={row.charge}>
              <td className="c-charge">{row.charge}</td>
              <td className="c-covers">{row.covers}</td>
              <td className="c-price fig">{row.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
