"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useScrollLinked } from "./useScrollLinked";

type Edge = "start" | "end" | "center" | `${number}`;
type Offset = `${Edge} ${Edge}`;

/**
 * Slides its children sideways as the page scrolls: the hero's lines parting,
 * the contact statement converging. `from` and `to` are CSS lengths ("0vw",
 * "-4vw"). The value is a pure function of scroll position. On the server and
 * under reduced motion it renders at `rest` (default: `to`).
 *
 *   target   "self" tracks this element; "page" tracks the first viewport of
 *            scrolling (for the hero)
 */
export function ScrollShift({
  children,
  from,
  to,
  rest,
  target = "self",
  offset = ["start end", "start 0.4"],
  as = "span",
  className,
  style,
}: {
  children: ReactNode;
  from: string;
  to: string;
  rest?: string;
  target?: "self" | "page";
  offset?: [Offset, Offset];
  as?: "span" | "div";
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  const live = useScrollLinked();
  const self = useScroll({ target: ref, offset });
  const page = useScroll();
  // "page": the first viewport height of scrolling, clamped
  const pageX = useTransform(page.scrollY, (y) => {
    const h = typeof window === "undefined" ? 1 : window.innerHeight || 1;
    return Math.min(1, Math.max(0, y / h));
  });
  const progress = target === "page" ? pageX : self.scrollYProgress;
  const x = useTransform(progress, [0, 1], [from, to]);
  const Tag = motion[as];

  return (
    <Tag
      ref={ref as never}
      className={className}
      style={{
        display: as === "span" ? "block" : undefined,
        ...style,
        x: live ? x : (rest ?? to),
        willChange: live ? "transform" : undefined,
      }}
    >
      {children}
    </Tag>
  );
}
