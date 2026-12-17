"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";

/**
 * Running text that rises into view line by line, each line out of its own
 * mask, when it scrolls in (RevealProvider sets data-in).
 *
 * The text stays ordinary flowing text: every word is its own small mask, and
 * once the layout is known each word is told which line it sits on, so a whole
 * line rises together and the lines follow one another. Nothing is re-wrapped,
 * so text never clips or jumps when the width changes; a resize only
 * renumbers the lines. Before JavaScript, and under reduced motion, it is
 * plain text.
 */
export function LineReveal({
  text,
  as: Tag = "p",
  className,
  delay = 0,
}: {
  text: string;
  as?: "p" | "span";
  className?: string;
  /** ms before the first line */
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = el.querySelectorAll<HTMLElement>(".lr-w");
    const number = () => {
      let line = -1;
      let top = -Infinity;
      words.forEach((word) => {
        const t = word.offsetTop;
        if (t > top + 4) {
          line += 1;
          top = t;
        }
        word.style.setProperty("--line", String(line));
      });
    };
    number();
    const ro = new ResizeObserver(number);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);

  const words = text.split(" ");
  return (
    <Tag ref={ref as never} className={`lr ${className ?? ""}`} data-reveal="lines" style={{ "--delay": `${delay}ms` } as CSSProperties}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="lr-w">
            <span className="lr-in">{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
