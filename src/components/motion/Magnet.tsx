"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Subtle magnetism: within `radius` px of the pointer, the child leans up to
 * `max` px towards it, then settles back. Fine pointers only (never on touch),
 * off under reduced motion, and it only moves the element itself: nothing
 * follows the cursor around the page.
 */
export function Magnet({
  children,
  radius = 80,
  max = 6,
  className,
}: {
  children: ReactNode;
  radius?: number;
  max?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);

  const onMove = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const reach = Math.max(box.width, box.height) / 2 + radius;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) {
      x.set(0);
      y.set(0);
      return;
    }
    x.set((dx / reach) * max);
    y.set((dy / reach) * max);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span
      ref={ref}
      className={className}
      style={{ display: "inline-block", x: sx, y: sy }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.span>
  );
}
