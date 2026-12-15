"use client";

import { useReducedMotion } from "framer-motion";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True only in the browser, after hydration, when the visitor has not asked
 * for reduced motion. Scroll-linked wrappers render plain, finished markup
 * until this is true, so the server HTML (and a no-JavaScript visit) shows
 * every element in its end state.
 */
export function useScrollLinked(): boolean {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const reduced = useReducedMotion();
  return hydrated && !reduced;
}
