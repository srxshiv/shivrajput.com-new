import type { CSSProperties } from "react";
import { Plus } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { experience } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { pad2 } from "@/lib/format";
import { Arrowed } from "@/components/ui/Arrowed";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Rich } from "@/components/ui/Rich";
import { Stone } from "@/components/ui/Stone";
import { Float } from "@/components/motion/Float";
import { ScrollShift } from "@/components/motion/ScrollShift";
import { Receipt } from "./experience/Receipt";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/* the six figures in a tight grid: the first three in colour, the rest in ink */
const FIGURE_INK = ["text-yellow", "text-coral", "text-lavender", "text-foreground", "text-foreground", "text-foreground"];

/**
 * The professional record, on charcoal, kept compact: the company and the
 * role, the numbers in one grid, and the five areas of work folded (one open
 * at a time) beside the receipt.
 * All MedikZo wording and figures are verbatim from `experience` in data.ts.
 */
export function Experience({ entry }: { entry: SectionEntry }) {
  const titleId = `${entry.id}-title`;
  return (
    <section
      id={entry.id}
      aria-labelledby={titleId}
      className="tone-ink relative overflow-x-clip pb-(--gap-block) pt-(--gap-s)"
    >
      {/* ── who, where, when ── */}
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="yellow" />
      </div>

      <div className="grid-page mt-(--sp-4) items-end gap-y-(--sp-5)">
        <h3 className="col-span-full -ml-[0.04em] text-[clamp(4rem,12.5vw,12.5rem)] font-[780] leading-[0.82] tracking-[-0.05em] [font-variation-settings:'wdth'_80] lg:col-span-7">
          <ScrollShift from="3vw" to="-2vw" offset={["start end", "end start"]}>
            {experience.company}
          </ScrollShift>
        </h3>
        <div className="col-span-full lg:col-span-5 lg:pb-[0.4em]">
          <p className="t-h2">{experience.role}</p>
          <p className="t-voice mt-1 text-muted">{experience.product}</p>
          <p className="t-mono mt-(--sp-3) text-faint">
            {experience.period} · {experience.location} · {experience.via}
          </p>
        </div>
      </div>

      <div className="grid-page mt-(--sp-7)">
        <p
          className="col-span-full max-w-[38em] text-[clamp(1.2rem,1.75vw,1.75rem)] font-[380] leading-[1.32] tracking-[-0.012em] lg:col-span-9"
          data-reveal="up"
        >
          {experience.blurb}
        </p>
      </div>

      {/* ── the numbers ── */}
      <div className="relative mt-(--gap-block)">
        <Float y={-36} className="pointer-events-none absolute -left-[7vw] -top-[6%] hidden w-[20vw] lg:block">
          <Stone paint="cobalt" shape="c" className="aspect-[5/4] w-full opacity-80" />
        </Float>
        <ul className="grid-page relative gap-y-(--sp-7)" aria-label={COPY.experience.figuresLabel}>
          {experience.impact.map((figure, i) => (
            <li key={figure.label} className="col-span-full sm:col-span-4">
              <div data-reveal="up" style={step(i % 3)}>
                <p
                  className={`nums whitespace-nowrap text-[clamp(2.4rem,4.3vw,4.6rem)] font-[760] leading-[0.92] tracking-[-0.04em] [font-variation-settings:'wdth'_80] ${FIGURE_INK[i % FIGURE_INK.length]}`}
                >
                  <Arrowed text={figure.value} className="nums" />
                </p>
                <p className="t-body mt-(--sp-2) max-w-[19em] text-muted">{figure.label}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ── what he did, one area at a time; the receipt lies beside it ── */}
      <div className="grid-page mt-(--gap-block) items-start gap-y-(--gap-block)">
        <div className="col-span-full lg:col-start-1 lg:col-end-9">
          <p className="t-label text-faint">{COPY.experience.areasLabel}</p>
          <p className="t-voice mt-1 text-muted">{COPY.experience.areasHint}</p>

          <div className="mt-(--sp-5) flex flex-col gap-(--sp-4)">
            {experience.areas.map((area, a) => (
              <details key={area.title} name="experience-areas" className="fold group" open={a === 0}>
                <summary className="flex items-start gap-(--sp-4)">
                  <span className="t-mono w-6 shrink-0 pt-[0.7em] text-faint" aria-hidden="true">
                    {pad2(a + 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="fold-title block text-[clamp(1.6rem,2.7vw,2.7rem)] font-[680] leading-[1] tracking-[-0.025em] [font-variation-settings:'wdth'_90]">
                      {area.title}
                    </span>
                    <span className="t-voice mt-1 block text-muted">{area.summary}</span>
                  </span>
                  <span className="mt-[0.2em] flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-foreground">
                    <Plus className="fold-mark h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                </summary>
                <div className="pb-(--sp-3) pl-[calc(1.5rem+var(--sp-4))] pr-(--sp-4) pt-(--sp-4)">
                  <ul className="flex flex-col gap-(--sp-3)">
                    {area.points.map((point, i) => (
                      <li key={i} className="flex gap-(--sp-3)">
                        <Stone
                          paint={(["yellow", "coral", "lavender", "cobalt"] as const)[i % 4]}
                          shape="pebble"
                          className="mt-[0.5em] h-2 w-2.5 shrink-0"
                        />
                        <p className="t-body max-w-[44em] leading-[1.6] text-muted">
                          <Rich text={point} />
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="t-mono mt-(--sp-4) text-faint">{area.stack.join(" · ")}</p>
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="col-span-full lg:sticky lg:top-28 lg:col-start-10 lg:col-end-13">
          <Receipt />
          <p className="t-hand mt-(--sp-4) hidden -rotate-3 text-[1.05rem] text-accent lg:block">
            {COPY.experience.receipt.hint}
          </p>
        </div>
      </div>
    </section>
  );
}
