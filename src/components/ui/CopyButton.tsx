"use client";

import { useRef, useState } from "react";
import { track } from "@/lib/track";
import { cx } from "./cx";
import { ButtonFaces } from "./Button";

/**
 * Copies a value (the email address) and says so, visibly for 2.2 s and to
 * screen readers through a polite live region. `from` names the place on the
 * page for the visitor log.
 */
export function CopyButton({
  value,
  from,
  label,
  copiedLabel,
  ariaLabel,
  appearance = "text",
  className,
}: {
  value: string;
  from: string;
  label: string;
  copiedLabel: string;
  ariaLabel: string;
  /** "text": a small underlined label; "button": the outline button */
  appearance?: "text" | "button";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = async () => {
    track("copy_email", { from });
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return; // clipboard blocked: the address is on the page to select by hand
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };

  const text = copied ? copiedLabel : label;

  return (
    <>
      {appearance === "button" ? (
        <button
          type="button"
          onClick={copy}
          aria-label={ariaLabel}
          className={cx("btn t-label min-w-[6.5rem]", className)}
          data-variant="outline"
        >
          <ButtonFaces>{text}</ButtonFaces>
        </button>
      ) : (
        <button
          type="button"
          onClick={copy}
          aria-label={ariaLabel}
          className={cx("u-link t-label cursor-pointer text-muted", className)}
          data-always=""
        >
          <span className="inline-block min-w-[3.6rem] text-left">{text}</span>
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
