"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ChevronUp,
  ChevronDown,
  X,
  ExternalLink,
  RotateCcw,
  Radio,
} from "lucide-react";

import SiteShell from "@/app/components/site/site-shell";
import CopyButton from "@/app/components/landing/copy-button";

interface CardState {
  collapsed: boolean;
  dismissed: boolean;
}

type CardId =
  | "overview"
  | "order"
  | "status"
  | "multipleStatus"
  | "callback"
  | "services"
  | "balance";

const INITIAL_CARDS: Record<CardId, CardState> = {
  overview: { collapsed: false, dismissed: false },
  order: { collapsed: false, dismissed: false },
  status: { collapsed: false, dismissed: false },
  multipleStatus: { collapsed: false, dismissed: false },
  callback: { collapsed: false, dismissed: false },
  services: { collapsed: false, dismissed: false },
  balance: { collapsed: false, dismissed: false },
};

/* ------------------------------------------------------------------ parts */

function DocCard({
  id,
  title,
  state,
  onToggle,
  onDismiss,
  children,
}: {
  id: CardId;
  title: string;
  state: CardState;
  onToggle: (id: CardId) => void;
  onDismiss: (id: CardId) => void;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="card">
      <div className="card__head">
        <h2 className="card__title">{title}</h2>
        <div className="card__tools">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onToggle(id)}
            title={state.collapsed ? "Expand" : "Collapse"}
            aria-expanded={!state.collapsed}
            aria-label={state.collapsed ? "Expand section" : "Collapse section"}
          >
            {state.collapsed ? (
              <ChevronDown className="ico" />
            ) : (
              <ChevronUp className="ico" />
            )}
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={() => onDismiss(id)}
            title="Close"
            aria-label="Hide section"
          >
            <X className="ico" />
          </button>
        </div>
      </div>

      {!state.collapsed && <div className="card__body">{children}</div>}
    </section>
  );
}

function ParamTable({ rows }: { rows: Array<[React.ReactNode, React.ReactNode]> }) {
  return (
    <div className="table-wrap">
      <table className="dtable">
        <thead>
          <tr>
            <th className="t-label">Parameter</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, value], index) => (
            <tr key={index}>
              <td className="t-key">{key}</td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SpecTable({ rows }: { rows: Array<[React.ReactNode, React.ReactNode]> }) {
  return (
    <div className="table-wrap">
      <table className="dtable">
        <tbody>
          {rows.map(([label, value], index) => (
            <tr key={index}>
              <td className="t-label">{label}</td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CodeBlock({
  label,
  code,
  tall = false,
}: {
  label: string;
  code: string;
  tall?: boolean;
}) {
  return (
    <div className={tall ? "code code--tall" : "code"}>
      <div className="code__label">
        <b>{label}</b>
        <span className="code__tools">
          <CopyButton value={code} label="Copy JSON" />
        </span>
      </div>
      <pre className="code__block">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------- page */

export default function ApiDocumentationPage() {
  const [origin, setOrigin] = useState("https://sociolizy.com");
  const [orderMode, setOrderMode] = useState<"Default" | "Custom Comments">(
    "Default"
  );
  const [userApiKey, setUserApiKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [cards, setCards] = useState<Record<CardId, CardState>>(INITIAL_CARDS);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }

    // Fetch member's API key if logged in
    fetch("/api/member/api-key")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.api_key) {
          setUserApiKey(data.api_key);
        }
      })
      .catch(() => {});
  }, []);

  const toggleCollapse = (id: CardId) => {
    setCards((prev) => ({
      ...prev,
      [id]: { ...prev[id], collapsed: !prev[id].collapsed },
    }));
  };

  const dismissCard = (id: CardId) => {
    setCards((prev) => ({
      ...prev,
      [id]: { ...prev[id], dismissed: true },
    }));
  };

  const resetAllCards = () => setCards(INITIAL_CARDS);

  const hasDismissedCards = Object.values(cards).some((c) => c.dismissed);

  const apiUrl = `${origin}/api/v1`;

  // JSON responses
  const orderDefaultResponse = `{
  "status": "success",
  "order": 32
}`;

  const orderCustomResponse = `{
  "status": "success",
  "order": 32
}`;

  const statusResponse = `{
  "order": "32",
  "status": "pending",
  "charge": "0.0360",
  "start_count": "0",
  "remains": "0"
}`;

  const multipleStatusResponse = `{
  "1": {
    "charge": "0.2781",
    "start_count": "5572",
    "status": "Completed",
    "remains": "0"
  },
  "10": {
    "error": "Incorrect order ID"
  }
}`;

  const webhookPayloadExample = `{
  "event": "order.updated",
  "order": 32,
  "invoice": "INV-20261102-45812",
  "service_id": "5",
  "status": "completed",
  "charge": "0.0360",
  "start_count": 1250,
  "remains": 0,
  "currency": "USD",
  "target": "https://instagram.com/p/Cxyz123",
  "timestamp": "2026-11-02T12:00:00.000Z"
}`;

  const webhookClientResponse = `{
  "status": "ok"
}`;

  const servicesResponse = `[
  {
    "service": "5",
    "name": "Instagram Followers [15K] ",
    "category": "Instagram - Followers [Guaranteed/Refill] - Less Drops ⭐",
    "rate": "1.02",
    "min": "500",
    "max": "10000",
    "type": "default",
    "desc": "usernames",
    "dripfeed": 1
  },
  {
    "service": "9",
    "name": "Instagram Followers - Max 300k - No refill - 30-40k/Day",
    "category": "Instagram - Followers [Guaranteed/Refill] - Less Drops ⭐",
    "rate": "0.04",
    "min": "500",
    "max": "300000",
    "type": "default",
    "desc": "usernames",
    "dripfeed": 1
  }
]`;

  const balanceResponse = `{
  "balance": "100.8429",
  "currency": "USD"
}`;

  const activeOrderResponse =
    orderMode === "Default" ? orderDefaultResponse : orderCustomResponse;

  return (
    <SiteShell>
      <div className="pg-body">
        <div className="container flow">
          {hasDismissedCards && (
            <div className="panel panel--accent">
              <div className="filters__row">
                <span>Some documentation sections are currently hidden.</span>
                <button
                  type="button"
                  className="chip"
                  onClick={resetAllCards}
                >
                  <RotateCcw className="ico ico--sm" aria-hidden="true" />
                  <span>Reset All Sections</span>
                </button>
              </div>
            </div>
          )}

          <div className="doc-list">
            {/* CARD 1: API Documentation Overview */}
            {!cards.overview.dismissed && (
              <DocCard
                id="overview"
                title="API Documentation"
                state={cards.overview}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <p className="doc__note">
                  Note: Please read the API intructions carefully. Its your solo
                  responsability what you add by our API.
                </p>

                <SpecTable
                  rows={[
                    ["HTTP Method", <b key="m">POST</b>],
                    ["Response format", "Json"],
                    [
                      "API URL",
                      <div className="doc__field" key="url">
                        <span className="doc__value">{apiUrl}</span>
                        <CopyButton value={apiUrl} label="Copy" />
                      </div>,
                    ],
                    [
                      "API Key",
                      userApiKey ? (
                        <div className="doc__field" key="key">
                          <span className="doc__value">
                            {showKey
                              ? userApiKey
                              : `${userApiKey.slice(0, 8)}••••••••••••••••`}
                          </span>
                          <button
                            type="button"
                            className="chip"
                            onClick={() => setShowKey(!showKey)}
                          >
                            <span>{showKey ? "Hide" : "Show"}</span>
                          </button>
                          <CopyButton value={userApiKey} label="Copy" />
                        </div>
                      ) : (
                        <div className="doc__field" key="key">
                          <span className="muted">Your personal API key</span>
                          <Link href="/auth/login" className="link">
                            Sign In to view Key
                          </Link>
                        </div>
                      ),
                    ],
                  ]}
                />
              </DocCard>
            )}

            {/* CARD 2: Place new Order */}
            {!cards.order.dismissed && (
              <DocCard
                id="order"
                title="Place new Order"
                state={cards.order}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <div className="field">
                  <label htmlFor="order-mode">Order type</label>
                  <select
                    id="order-mode"
                    className="select"
                    value={orderMode}
                    onChange={(e) =>
                      setOrderMode(
                        e.target.value as "Default" | "Custom Comments"
                      )
                    }
                  >
                    <option value="Default">Default</option>
                    <option value="Custom Comments">Custom Comments</option>
                  </select>
                </div>

                <ParamTable
                  rows={[
                    ["key", "Your API key"],
                    ["action", <span className="mono" key="a">add</span>],
                    ["service", "Service ID"],
                    ["link", "Link to page"],
                    ...(orderMode === "Default"
                      ? ([
                          ["quantity", "Needed quantity"],
                          ["runs (optional)", "Runs to deliver"],
                          ["interval (optional)", "Interval in minutes"],
                        ] as Array<[React.ReactNode, React.ReactNode]>)
                      : ([
                          [
                            "comments",
                            <span className="mono" key="c">
                              Comments list separated by \r\n or \n
                            </span>,
                          ],
                        ] as Array<[React.ReactNode, React.ReactNode]>)),
                    [
                      <span className="flag" key="cb">
                        callback (optional)
                      </span>,
                      "Callback URL to receive instant order status updates",
                    ],
                  ]}
                />

                <CodeBlock label="Example response:" code={activeOrderResponse} />
              </DocCard>
            )}

            {/* CARD 3: Status Order */}
            {!cards.status.dismissed && (
              <DocCard
                id="status"
                title="Status Order"
                state={cards.status}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <ParamTable
                  rows={[
                    ["key", "Your API key"],
                    ["action", <span className="mono" key="a">status</span>],
                    ["order", "Order ID"],
                  ]}
                />

                <CodeBlock label="Example response:" code={statusResponse} />
              </DocCard>
            )}

            {/* CARD 4: Multiple Status Order */}
            {!cards.multipleStatus.dismissed && (
              <DocCard
                id="multipleStatus"
                title="Multiple Status Order"
                state={cards.multipleStatus}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <ParamTable
                  rows={[
                    ["key", "Your API key"],
                    ["action", <span className="mono" key="a">status</span>],
                    ["orders", "Order IDs separated by comma (e.g. 1,2,3)"],
                  ]}
                />

                <CodeBlock
                  label="Example response:"
                  code={multipleStatusResponse}
                />
              </DocCard>
            )}

            {/* CARD: Order Callback */}
            {!cards.callback.dismissed && (
              <DocCard
                id="callback"
                title="Order Callback"
                state={cards.callback}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <SpecTable
                  rows={[
                    ["HTTP Method", <b key="m">POST</b>],
                    [
                      "Response format",
                      <span className="mono" key="f">
                        application/json
                      </span>,
                    ],
                    [
                      "Headers",
                      <div className="flow flow--xs" key="h">
                        <span className="mono">
                          <span className="flag">User-Agent:</span>{" "}
                          Master-SMM-Webhook-Engine/1.0
                        </span>
                        <span className="mono">
                          <span className="flag">X-SMM-Event:</span>{" "}
                          order.updated
                        </span>
                        <span className="mono">
                          <span className="flag">X-SMM-Signature:</span>{" "}
                          HMAC-SHA256 signature
                        </span>
                      </div>,
                    ],
                    [
                      "Setup",
                      <span key="s">
                        Pass <span className="mono flag">callback</span>{" "}
                        parameter in <span className="mono">action=add</span>, or
                        configure your default Callback URL below.
                      </span>,
                    ],
                  ]}
                />

                <CodeBlock label="Example payload:" code={webhookPayloadExample} />

                <CodeBlock
                  label="Expected response (HTTP 200 OK):"
                  code={webhookClientResponse}
                />

                <div className="panel panel--accent">
                  <span className="panel__title">
                    <Radio className="ico ico--sm" aria-hidden="true" />
                    Webhook &amp; Callback Configuration
                  </span>
                  <p>
                    Webhook callback URLs and connectivity test pings can be
                    configured directly in your Member Account settings.
                  </p>
                  <div>
                    <Link href="/member/account" className="btn btn--ink btn--sm">
                      <span>Manage in Account</span>
                      <ExternalLink className="ico ico--sm" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </DocCard>
            )}

            {/* CARD 5: Services Lists */}
            {!cards.services.dismissed && (
              <DocCard
                id="services"
                title="Services Lists"
                state={cards.services}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <ParamTable
                  rows={[
                    ["key", "Your API key"],
                    ["action", <span className="mono" key="a">services</span>],
                  ]}
                />

                <CodeBlock
                  label="Example response:"
                  code={servicesResponse}
                  tall
                />
              </DocCard>
            )}

            {/* CARD 6: User Balance */}
            {!cards.balance.dismissed && (
              <DocCard
                id="balance"
                title="User Balance"
                state={cards.balance}
                onToggle={toggleCollapse}
                onDismiss={dismissCard}
              >
                <ParamTable
                  rows={[
                    ["key", "Your API key"],
                    ["action", <span className="mono" key="a">balance</span>],
                  ]}
                />

                <CodeBlock label="Example response:" code={balanceResponse} />
              </DocCard>
            )}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
