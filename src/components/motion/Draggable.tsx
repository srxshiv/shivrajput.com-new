"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

const QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Lets a paper object be picked up and dropped: it follows the pointer while
 * held and settles back where it was. Mouse and trackpad only: on touch it is
 * an ordinary element, so it can never trap a scroll. Off under reduced motion.
 */
export function Draggable({ children, className }: { children: ReactNode; className?: string }) {
  const fine = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
  const reduced = useReducedMotion();
  const enabled = fine && !reduced;
  return (
    <motion.div
      className={className}
      drag={enabled}
      dragSnapToOrigin
      dragElastic={0.18}
      dragConstraints={{ top: -60, bottom: 60, left: -60, right: 60 }}
      whileDrag={{ scale: 1.02 }}
      style={{ cursor: enabled ? "grab" : undefined, touchAction: enabled ? "none" : undefined }}
    >
      {children}
    </motion.div>
  );
}
