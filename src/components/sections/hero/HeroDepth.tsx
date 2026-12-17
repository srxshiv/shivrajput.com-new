"use client";

import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useScrollLinked } from "@/components/motion/useScrollLinked";

/**
 * The hero as a set of layers at different depths. As the visitor scrolls
 * away, each layer answers the same scroll at its own rate: the supporting
 * copy rises a little faster than the page and fades first, the headline
 * lags, shrinks slightly and sinks back, the constellation lags most, as if
 * farthest away. Nothing is pinned; the hero simply recedes while About
 * arrives over it.
 *
 * Every value is a pure function of scroll position, so it never drifts and
 * scrolling back restores the composition exactly. Full strength on wide
 * screens, a lighter version on small ones, none under reduced motion (and
 * none on the server, so the HTML shows the finished composition).
 */

type Depth = {
  /** px of vertical travel over the hero's scroll; positive lags behind the page */
  y?: number;
  /** horizontal travel, in vw */
  x?: number;
  /** how much smaller it ends */
  shrink?: number;
  /** fraction of the scroll by which it has faded */
  fadeBy?: number;
  /** how far it fades (1 = to nothing) */
  fade?: number;
};

export const DEPTHS = {
  meta: { y: -70, fadeBy: 0.4, fade: 1 },
  lede: { y: -110, fadeBy: 0.5, fade: 1 },
  title: { y: 120, shrink: 0.13, fadeBy: 0.95, fade: 0.85 },
  serif: { x: -3.2 },
  grotesk: { x: 2.2 },
  stars: { y: 230, shrink: 0.08, fadeBy: 0.7, fade: 1 },
} satisfies Record<string, Depth>;

type Ctx = { progress: MotionValue<number>; strength: MotionValue<number> };
const DepthContext = createContext<Ctx | null>(null);

export function HeroDepth({
  id,
  labelledBy,
  className,
  style,
  children,
}: {
  id: string;
  labelledBy: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const live = useScrollLinked();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const strength = useMotionValue(0);

  useEffect(() => {
    if (!live) {
      strength.set(0);
      return;
    }
    const wide = window.matchMedia("(min-width: 768px)");
    const apply = () => strength.set(wide.matches ? 1 : 0.4);
    apply();
    wide.addEventListener("change", apply);
    return () => wide.removeEventListener("change", apply);
  }, [live, strength]);

  return (
    <DepthContext.Provider value={{ progress: scrollYProgress, strength }}>
      <section ref={ref} id={id} aria-labelledby={labelledBy} className={className} style={style}>
        {children}
      </section>
    </DepthContext.Provider>
  );
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** One layer of the hero. `as` keeps the semantics (the headline is the h1). */
export function Layer({
  depth,
  as = "div",
  id,
  className,
  style,
  children,
}: {
  depth: keyof typeof DEPTHS;
  as?: "div" | "h1" | "span";
  id?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ctx = useContext(DepthContext);
  if (!ctx) throw new Error("Layer must be inside HeroDepth");
  const d: Depth = DEPTHS[depth];
  const { progress, strength } = ctx;

  const y = useTransform([progress, strength], ([p, s]: number[]) => (d.y ?? 0) * clamp01(p) * s);
  const x = useTransform([progress, strength], ([p, s]: number[]) => `${((d.x ?? 0) * clamp01(p) * s).toFixed(3)}vw`);
  const scale = useTransform([progress, strength], ([p, s]: number[]) => 1 - (d.shrink ?? 0) * clamp01(p) * s);
  const opacity = useTransform([progress, strength], ([p, s]: number[]) =>
    d.fadeBy ? 1 - (d.fade ?? 1) * clamp01(p / d.fadeBy) * s : 1
  );

  const Tag = motion[as];
  return (
    <Tag
      id={id}
      className={className}
      style={{
        ...style,
        y: d.y ? y : undefined,
        x: d.x ? x : undefined,
        scale: d.shrink ? scale : undefined,
        opacity: d.fadeBy ? opacity : undefined,
      }}
    >
      {children}
    </Tag>
  );
}
