"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useScrollLinked } from "./useScrollLinked";

/**
 * Parallax depth for a free element. While it crosses the viewport it
 * travels `y` px against the scroll (positive: nearer, moving faster than the
 * page; negative: further away, lagging behind) and may turn through
 * `rotate` degrees. A pure function of scroll position: no spring, no lag.
 * Still on the server and under reduced motion.
 */
export function Float({
  children,
  y = 40,
  rotate = 0,
  className,
  style,
}: {
  children?: ReactNode;
  y?: number;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useScrollLinked();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const ty = useTransform(scrollYProgress, [0, 1], [y, -y]);
  const turn = useTransform(scrollYProgress, [0, 1], [-rotate, rotate]);
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{
        ...style,
        y: live ? ty : 0,
        rotate: live && rotate ? turn : 0,
        willChange: live ? "transform" : undefined,
      }}
    >
      {children}
    </motion.div>
  );
}
