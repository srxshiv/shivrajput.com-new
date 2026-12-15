import type { Paint } from "./Stone";
import { Stone } from "./Stone";
import { cx } from "./cx";

/**
 * The small line that names a section: a pebble in the section's colour, its
 * number, its name. This is the section's <h2>; the big type beneath it is
 * free to say something more interesting than a label.
 */
export function Eyebrow({
  id,
  number,
  label,
  paint,
  className,
}: {
  id: string;
  number: string;
  label: string;
  paint: Paint;
  className?: string;
}) {
  return (
    <h2 id={id} className={cx("t-label flex items-center gap-(--sp-3)", className)} data-reveal="up">
      <Stone paint={paint} shape="pebble" className="h-3 w-3.5 -rotate-12" />
      <span className="t-mono text-faint" aria-hidden="true">
        {number}
      </span>
      {label}
    </h2>
  );
}
