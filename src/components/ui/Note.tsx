import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";

type Stroke = "none" | "underline" | "arrow" | "tick";
type ArrowTo = "up-left" | "up-right" | "down-left" | "down-right";

/* hand-drawn, slightly uneven on purpose; 1.5px, set in CSS (.note-stroke) */
const ARROWS: Record<ArrowTo, { d: string; head: string; style: CSSProperties }> = {
  "up-left": {
    d: "M58 44 C 40 46, 18 38, 8 8",
    head: "M3 19 L8 8 L18 13",
    style: { left: "-3.25rem", top: "-3rem" },
  },
  "up-right": {
    d: "M6 44 C 24 46, 46 38, 56 8",
    head: "M46 13 L56 8 L61 19",
    style: { right: "-3.25rem", top: "-3rem" },
  },
  "down-left": {
    d: "M58 6 C 40 4, 18 12, 8 42",
    head: "M3 31 L8 42 L18 37",
    style: { left: "-3.25rem", bottom: "-3rem" },
  },
  "down-right": {
    d: "M6 6 C 24 4, 46 12, 56 42",
    head: "M46 37 L56 42 L61 31",
    style: { right: "-3.25rem", bottom: "-3rem" },
  },
};

/**
 * A pencil note in the margin: Shiv's voice in serif italic, lowercase, a
 * little rotated. Cobalt on paper, sanguine on the warm stock (it follows
 * --pencil). Keep it to 14 words and one per viewport.
 */
export function Note({
  children,
  stroke = "none",
  arrow = "down-left",
  rotate = -2,
  fixed = false,
  enter = false,
  as: Tag = "p",
  className,
}: {
  children: ReactNode;
  stroke?: Stroke;
  /** where the arrow points, when stroke is "arrow" */
  arrow?: ArrowTo;
  /** degrees */
  rotate?: number;
  /** keep the rotated margin look on a phone instead of becoming a sidenote */
  fixed?: boolean;
  /** animate on load with CSS (hero) instead of on scroll */
  enter?: boolean;
  as?: "p" | "span" | "div";
  className?: string;
}) {
  const anim = enter ? { "data-enter": "pencil" } : { "data-reveal": "pencil" };
  const a = ARROWS[arrow];
  return (
    <Tag
      className={cx("note t-voice", className)}
      style={{ "--note-rotate": `${rotate}deg` } as CSSProperties}
      data-fixed={fixed ? "" : undefined}
      {...anim}
    >
      {children}
      {stroke === "underline" && (
        <svg
          className="note-stroke"
          viewBox="0 0 200 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ left: 0, right: 0, bottom: "-0.35em", width: "100%", height: "0.5em" }}
        >
          <path d="M2 6 C 30 2, 52 8, 84 5 S 142 3, 198 6" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {stroke === "arrow" && (
        <svg
          className="note-stroke"
          viewBox="0 0 64 50"
          width="64"
          height="50"
          aria-hidden="true"
          style={a.style}
        >
          <path d={a.d} />
          <path d={a.head} />
        </svg>
      )}
      {stroke === "tick" && (
        <svg
          className="note-stroke"
          viewBox="0 0 22 18"
          width="22"
          height="18"
          aria-hidden="true"
          style={{ left: "-1.75rem", top: "0.15em" }}
        >
          <path d="M2 10 C 5 12, 7 14, 8 16 C 11 9, 15 5, 20 2" />
        </svg>
      )}
    </Tag>
  );
}
