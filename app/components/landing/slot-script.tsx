"use client";

import { useEffect } from "react";

type SlotValue = string | { src: string; alt?: string };
type SlotMap = Record<string, SlotValue>;

declare global {
  interface Window {
    hallmarkSlots?: (map: SlotMap) => void;
  }
}

/**
 * Dev helper: mounts a real <img> into any [data-slot] element by key.
 * Slots are resolved by iterating the DOM instead of building a CSS selector
 * from the key, so a caller-supplied key can never inject selector syntax.
 */
export default function SlotScript() {
  useEffect(() => {
    window.hallmarkSlots = (map) => {
      const slots = new Map<string, HTMLElement>();
      document.querySelectorAll<HTMLElement>("[data-slot]").forEach((element) => {
        const key = element.dataset.slot;
        if (key) slots.set(key, element);
      });

      for (const [key, value] of Object.entries(map)) {
        const slot = slots.get(key);
        if (!slot) continue;

        const src = typeof value === "string" ? value : value?.src;
        if (!src) continue;

        const declaredAlt =
          typeof value === "object" && typeof value?.alt === "string"
            ? value.alt
            : "";

        const image = new Image();
        image.src = src;
        image.alt = declaredAlt || slot.dataset.alt || "";

        slot.querySelectorAll(":scope > img").forEach((old) => old.remove());
        slot.prepend(image);
      }
    };

    return () => {
      delete window.hallmarkSlots;
    };
  }, []);

  return null;
}
