"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

const RESET_MS = 2000;

type CopyState = "idle" | "copied" | "error";

export default function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [state, setState] = useState<CopyState>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const handleCopy = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current);

    try {
      if (
        typeof navigator === "undefined" ||
        typeof navigator.clipboard?.writeText !== "function"
      ) {
        throw new Error("clipboard-unavailable");
      }
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("error");
    }

    timerRef.current = setTimeout(() => setState("idle"), RESET_MS);
  }, [value]);

  const visible =
    state === "copied" ? "Copied" : state === "error" ? "Failed" : label;

  const announcement =
    state === "copied"
      ? "Copied to clipboard"
      : state === "error"
        ? "Copy failed. Select the text and copy it manually."
        : "";

  return (
    <>
      <button type="button" className="copy" onClick={handleCopy}>
        {visible}
      </button>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </>
  );
}
