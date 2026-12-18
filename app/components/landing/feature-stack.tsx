"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

const STEPS = [
  {
    id: "work-1",
    num: "01",
    title: "Order form",
    line: "Pick a service, paste the public link, set the quantity. No password is ever asked for.",
  },
  {
    id: "work-2",
    num: "02",
    title: "Dispatch queue",
    line: "The order leaves for a provider node in under a second and is tracked from the first row.",
  },
  {
    id: "work-3",
    num: "03",
    title: "Delivery receipt",
    line: "Every step lands on one receipt you can copy for the client or hand to a support ticket.",
  },
];

export default function FeatureStack() {
  const [active, setActive] = useState("work-1");
  const runRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = runRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const figures = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
    if (!figures.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target instanceof HTMLElement && visible.target.dataset.step) {
          setActive(visible.target.dataset.step);
        }
      },
      { rootMargin: "-28% 0px -46% 0px", threshold: [0.05, 0.3, 0.6] }
    );

    figures.forEach((figure) => observer.observe(figure));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="stack" id="work" aria-labelledby="work-title">
      <div className="container stack__grid">
        <div className="stack__pane">
          <p className="kicker">How it works</p>
          <h2 id="work-title">The whole order, from link to delivery.</h2>
          <p className="lead">
            Three screens from the panel, in the order you meet them.
          </p>

          <ol className="steps">
            {STEPS.map((step) => (
              <li key={step.id}>
                <a
                  href={`#${step.id}`}
                  className={`steps__item${active === step.id ? " is-active" : ""}`}
                  aria-current={active === step.id ? "true" : undefined}
                  onClick={() => setActive(step.id)}
                >
                  <span className="steps__num">{step.num}</span>
                  <span>
                    <span className="steps__title">{step.title}</span>
                    <span className="steps__line">{step.line}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>

          <Link href="/auth/register" className="btn btn--ink stack__cta">
            Create free account
          </Link>
        </div>

        <div className="stack__run" ref={runRef}>
          <figure
            className="stack__fig"
            id="work-1"
            data-slot="work-1"
            data-step="work-1"
            data-alt="Panel new order form: Instagram followers, link, quantity 2,500, sample charge $1.45"
          >
            <figcaption className="visually-hidden">
              New order screen: Instagram followers, a public profile link,
              quantity 2,500 and a $1.45 sample charge.
            </figcaption>
            <div className="sheet sheet--order" aria-hidden="true">
              <div className="ui">
                <div className="ui__head">
                  <span className="ui__title">New order</span>
                  <span className="ui__ref fig">#S-2481</span>
                </div>
                <dl className="fields">
                  <div className="fields__row">
                    <dt>Service</dt>
                    <dd>Instagram · Followers</dd>
                  </div>
                  <div className="fields__row">
                    <dt>Link</dt>
                    <dd>instagram.com/example.studio</dd>
                  </div>
                  <div className="fields__row">
                    <dt>Quantity</dt>
                    <dd className="fig">2,500</dd>
                  </div>
                  <div className="fields__row">
                    <dt>Charge</dt>
                    <dd className="fig">$1.45</dd>
                  </div>
                </dl>
                <div className="ui__choices">
                  <span className="groove">
                    <span className="is-on">Drip feed</span>
                    <span>Instant</span>
                  </span>
                  <span className="ui__btn">Submit order</span>
                </div>
                <div className="ui__pills">
                  <span className="status">Refill 30 days</span>
                  <span className="status">No password</span>
                  <span className="status status--plain fig">Balance $24.80</span>
                </div>
              </div>
            </div>
          </figure>

          <figure
            className="stack__fig"
            id="work-2"
            data-slot="work-2"
            data-step="work-2"
            data-alt="Panel dispatch queue: three sample orders moving to provider nodes"
          >
            <figcaption className="visually-hidden">
              Dispatch queue screen: three active orders moving to provider
              nodes with processing, pending and queued statuses.
            </figcaption>
            <div className="sheet sheet--dispatch" aria-hidden="true">
              <div className="ui">
                <div className="ui__head">
                  <span className="ui__title">Dispatch queue</span>
                  <span className="ui__ref fig">3 active</span>
                </div>
                <div className="queue">
                  <div className="queue__row queue__row--head">
                    <span>Order</span>
                    <span>Service</span>
                    <span>Qty</span>
                    <span>Status</span>
                  </div>
                  <div className="queue__row">
                    <span className="fig">#S-2481</span>
                    <span>IG · Followers</span>
                    <span className="fig">2,500</span>
                    <span className="status">Processing</span>
                  </div>
                  <div className="queue__row">
                    <span className="fig">#S-2480</span>
                    <span>TT · Likes</span>
                    <span className="fig">1,000</span>
                    <span className="status">Processing</span>
                  </div>
                  <div className="queue__row">
                    <span className="fig">#S-2479</span>
                    <span>YT · Views</span>
                    <span className="fig">5,000</span>
                    <span className="status">Pending</span>
                  </div>
                  <div className="queue__row">
                    <span className="fig">#S-2478</span>
                    <span>SP · Plays</span>
                    <span className="fig">4,000</span>
                    <span className="status status--plain">Queued</span>
                  </div>
                </div>
                <div className="queue__foot">
                  <span className="ui__client">Node ap-southeast-2 · auto retry on</span>
                  <span className="ui__btn">Sync status</span>
                </div>
              </div>
            </div>
          </figure>

          <figure
            className="stack__fig"
            id="work-3"
            data-slot="work-3"
            data-step="work-3"
            data-alt="Panel delivery receipt: sample order completed with a three-step tracking trail"
          >
            <figcaption className="visually-hidden">
              Delivery receipt screen: order S-2481 completed in 41 minutes with
              a three-step tracking trail.
            </figcaption>
            <div className="sheet sheet--done" aria-hidden="true">
              <div className="ui">
                <div className="done__top">
                  <span className="done__ref fig">Order #S-2481 · Instagram Followers</span>
                  <div className="done__row">
                    <span className="ui__title">Delivered in 41 min</span>
                    <span className="pressed done__stamp">Completed</span>
                  </div>
                </div>
                <ol className="done__track">
                  <li>
                    <span className="fig">09:12</span>
                    <span>Order received · charge $1.45</span>
                    <span>0.15s</span>
                  </li>
                  <li>
                    <span className="fig">09:13</span>
                    <span>Sent to provider node</span>
                    <span>2,500</span>
                  </li>
                  <li className="is-last">
                    <span className="fig">09:53</span>
                    <span>Start count 1,200 · finish 3,700</span>
                    <span>Done</span>
                  </li>
                </ol>
                <div className="ui__choices">
                  <span className="groove">
                    <span className="is-on">Copy receipt</span>
                    <span>Open ticket</span>
                  </span>
                  <span className="ui__btn">Place reorder</span>
                </div>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
