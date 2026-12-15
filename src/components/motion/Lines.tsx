import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Display text set as separate lines, each rising out of its own clipped box.
 *
 *   mode "reveal"  plays when scrolled into view (default)
 *   mode "enter"   plays on load with CSS only, no JavaScript (hero)
 *   mode "none"    static
 *
 * A Server Component: the animation is all CSS. The lines are decided by the
 * caller, so the line count (and the block's height) is fixed before fonts load.
 */
export function Lines({
  lines,
  as,
  mode = "reveal",
  className,
  lineClassName,
  start = 0,
  id,
}: {
  lines: { key: string; content: ReactNode; className?: string; style?: CSSProperties }[];
  as?: ElementType;
  mode?: "reveal" | "enter" | "none";
  className?: string;
  lineClassName?: string;
  /** stagger index of the first line, to chain after something else */
  start?: number;
  id?: string;
}) {
  const Tag: ElementType = as ?? "p";
  const attr =
    mode === "reveal" ? { "data-reveal": "line" } : mode === "enter" ? { "data-enter": "line" } : {};
  return (
    <Tag className={className} id={id}>
      {lines.map((line, i) => (
        <span
          key={line.key}
          className={["line", lineClassName, line.className].filter(Boolean).join(" ")}
          style={{ "--i": start + i, ...line.style } as CSSProperties}
          {...attr}
        >
          <span className="line-in">{line.content}</span>
        </span>
      ))}
    </Tag>
  );
}
