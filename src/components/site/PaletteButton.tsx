"use client";

import { COPY } from "@/lib/copy";

/** The event the command palette listens for. */
export const OPEN_PALETTE = "open-palette";

export function openPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE));
}

/** A small square button showing the shortcut; opens the command palette. */
export function PaletteButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label={COPY.chrome.palette.open}
      title={COPY.chrome.palette.open}
      className={`icon-button t-mono text-[11px] ${className}`}
    >
      ⌘K
    </button>
  );
}
