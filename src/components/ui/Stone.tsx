import type { CSSProperties } from "react";
import { cx } from "./cx";

export type Paint = "cobalt" | "coral" | "lavender" | "yellow" | "ink" | "ivory";

const PAINT: Record<Paint, string> = {
  cobalt: "bg-cobalt",
  coral: "bg-coral",
  lavender: "bg-lavender",
  yellow: "bg-yellow",
  ink: "bg-ink",
  ivory: "bg-ivory",
};

/**
 * A stone: the organic shape the page is built from. One element with an
 * uneven border-radius and a flat paint. Stones sit behind pictures, mark
 * sections, and stack into the cairn in the hero. Decorative: hidden from
 * assistive tech.
 */
export function Stone({
  paint,
  shape = "a",
  className,
  style,
  children,
}: {
  paint: Paint;
  shape?: "a" | "b" | "c" | "d" | "pebble" | "round";
  className?: string;
  style?: CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <span className={cx("stone", PAINT[paint], className)} data-shape={shape} style={style} aria-hidden="true">
      {children}
    </span>
  );
}
