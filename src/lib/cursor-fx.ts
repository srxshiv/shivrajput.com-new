"use client";

import { useSyncExternalStore } from "react";

/**
 * What the cursor leaves behind on the background: black ink (the default)
 * or colourless water ripples, on either ground.
 * Chosen in the theme menu, remembered in localStorage, and shared through
 * one event, so the menu and the background layer stay in step.
 */
export type CursorFx = "ink" | "waves";

const KEY = "cursor-fx";
const EVENT = "cursor-fx-change";

function read(): CursorFx {
  try {
    return localStorage.getItem(KEY) === "waves" ? "waves" : "ink";
  } catch {
    return "ink";
  }
}

export function setCursorFx(value: CursorFx) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  // another tab changed it
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The visitor's choice; null on the server and during hydration, so nothing is drawn twice. */
export function useCursorFx(): CursorFx | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
