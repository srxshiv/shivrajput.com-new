"use client";

import { type CSSProperties } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useScrollLinked } from "@/components/motion/useScrollLinked";

type StoneSpec = {
  label: string;
  /** Tailwind classes for paint and text colour */
  paint: string;
  shape: string;
  /** geometry inside the cairn's box, in % */
  box: CSSProperties;
  tilt: number;
  /** how far this stone lifts (px) and turns (deg) as the hero scrolls away */
  lift: number;
  turn: number;
};

/**
 * The cairn: four stones balanced on one another, the way hikers mark a
 * trail in the hills Shiv is from. Here it is the stack he works across,
 * infrastructure at the bottom, interfaces on top. The stones drop into place
 * on load (CSS only) and drift apart as the page scrolls on, each at its own
 * depth.
 */
export function Cairn({ labels, className }: { labels: [string, string, string, string]; className?: string }) {
  const live = useScrollLinked();
  const { scrollY } = useScroll();
  // 0 → 1 over the first viewport of scrolling
  const progress = useTransform(scrollY, (y) => {
    const h = typeof window === "undefined" ? 1 : window.innerHeight || 1;
    return Math.min(1, Math.max(0, y / h));
  });

  const stones: StoneSpec[] = [
    {
      label: labels[3],
      paint: "bg-cobalt text-ivory",
      shape: "d",
      box: { left: "0%", width: "100%", bottom: "0%", height: "31%" },
      tilt: -3,
      lift: 0,
      turn: 0,
    },
    {
      label: labels[2],
      paint: "bg-coral text-ink",
      shape: "b",
      box: { left: "10%", width: "80%", bottom: "27.5%", height: "25%" },
      tilt: 4,
      lift: -70,
      turn: -5,
    },
    {
      label: labels[1],
      paint: "bg-lavender text-ink",
      shape: "c",
      box: { left: "20%", width: "57%", bottom: "49%", height: "21%" },
      tilt: -6,
      lift: -150,
      turn: 9,
    },
    {
      label: labels[0],
      paint: "bg-yellow text-ink",
      shape: "pebble",
      box: { left: "33%", width: "38%", bottom: "66.5%", height: "16%" },
      tilt: 7,
      lift: -250,
      turn: -14,
    },
  ];

  return (
    <div className={className} role="img" aria-label={`A cairn of four stones: ${labels.join(", ")}.`}>
      <div className="relative h-full w-full">
        {stones.map((stone, i) => (
          <CairnStone key={stone.label} stone={stone} index={i} progress={progress} live={live} />
        ))}
      </div>
    </div>
  );
}

function CairnStone({
  stone,
  index,
  progress,
  live,
}: {
  stone: StoneSpec;
  index: number;
  progress: MotionValue<number>;
  live: boolean;
}) {
  const y = useTransform(progress, [0, 1], [0, stone.lift]);
  const rotate = useTransform(progress, [0, 1], [0, stone.turn]);
  return (
    <motion.div
      className="absolute"
      style={{ ...stone.box, y: live ? y : 0, rotate: live ? rotate : 0, willChange: live ? "transform" : undefined }}
      aria-hidden="true"
    >
      {/* the drop is CSS, so the pile builds before any script runs */}
      <div className="h-full w-full" data-enter="drop" style={{ "--i": index, "--delay": "250ms" } as CSSProperties}>
        <div
          className={`stone flex h-full w-full items-center justify-center ${stone.paint}`}
          data-shape={stone.shape}
          style={{ rotate: `${stone.tilt}deg` }}
        >
          <span className="t-voice text-[clamp(0.8rem,1.25vw,1.2rem)] leading-none" style={{ rotate: `${-stone.tilt}deg` }}>
            {stone.label}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
