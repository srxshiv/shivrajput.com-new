"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useScrollLinked } from "./useScrollLinked";

/**
 * Subtle parallax for an image inside its frame: the layer is taller than the
 * frame and travels ±range% while the frame crosses the viewport. A pure
 * function of scroll position: no spring, no easing, so it can never lag.
 * Put it inside a positioned box with hidden overflow (Plate does this).
 */
export function Drift({ children, range = 6 }: { children: ReactNode; range?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useScrollLinked();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-range}%`, `${range}%`]);

  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }}>
      <motion.div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${-range}%`,
          height: `${100 + range * 2}%`,
          y: live ? y : 0,
          willChange: live ? "transform" : undefined,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
