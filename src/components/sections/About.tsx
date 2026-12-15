import type { CSSProperties } from "react";
import type { SectionEntry } from "@/lib/sections";
import { COPY } from "@/lib/copy";

const step = (i: number) => ({ "--i": i, "--step": "110ms" }) as CSSProperties;

/**
 * About: a letter from Shiv, written by hand across the full width of a
 * ruled notebook page. The heading is set like SELECTED WORK; the letter is
 * in a casual, readable hand, every line sitting on a rule (globals.css,
 * .letter-sheet). The paragraphs fade in one after another. Nothing moves.
 */
export function About({ entry }: { entry: SectionEntry }) {
  const T = COPY.about;
  const titleId = `${entry.id}-title`;
  let i = 0;

  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative py-(--gap-l)">
      <div className="wrap">
        <p className="t-label tracking-[0.22em] text-faint" data-reveal="up">
          {T.label}
        </p>
        <h2 id={titleId} className="mt-(--sp-4) flex items-baseline gap-(--sp-4)" data-reveal="up">
          <span className="t-mono text-faint" aria-hidden="true">
            {entry.number}
          </span>
          <span className="text-[clamp(2.75rem,7.2vw,7.75rem)] font-[720] uppercase leading-[0.88] tracking-[-0.035em] [font-variation-settings:'wdth'_82]">
            {T.title}
          </span>
        </h2>

        {/* the letter, on its ruled page */}
        <article className="letter-sheet mt-(--gap-s)">
          <p className="letter-greeting" data-reveal="fade" style={step(i++)}>
            {T.greeting}
          </p>
          {T.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} data-reveal="fade" style={step(i++)}>
              {paragraph}
            </p>
          ))}
          <p data-reveal="fade" style={step(i++)}>
            {T.closing}
          </p>
          <p className="letter-sign" data-reveal="fade" style={step(i++)}>
            {T.signature}
          </p>
        </article>
      </div>
    </section>
  );
}
