import type { CSSProperties } from "react";
import { Plus } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { experience } from "@/lib/data";
import { education } from "@/lib/human-data";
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

/* the six figures, set like a constellation: three large in colour, three smaller */
const FIGURE_PLACES = [
  { place: "lg:col-start-1 lg:col-end-6", size: "t-figure", ink: "text-yellow", drift: 24 },
  { place: "lg:col-start-7 lg:col-end-10 lg:mt-(--sp-9)", size: "t-figure", ink: "text-coral", drift: -30 },
  { place: "lg:col-start-3 lg:col-end-10 lg:mt-(--sp-8)", size: "t-figure", ink: "text-lavender", drift: 18 },
  { place: "lg:col-start-1 lg:col-end-4 lg:mt-(--gap-s)", size: "t-display-l", ink: "text-foreground", drift: -14 },
  { place: "lg:col-start-5 lg:col-end-9 lg:mt-(--gap-block)", size: "t-display-l", ink: "text-foreground", drift: 22 },
  { place: "lg:col-start-9 lg:col-end-13 lg:mt-(--gap-s)", size: "t-display-l", ink: "text-foreground", drift: -20 },
];

/**
 * The professional record, on charcoal. It opens on the company and the
 * numbers; the five areas of work are folded, one open at a time, so the
 * detail is there for anyone who wants it without being a wall of text.
 * All MedikZo wording and figures are verbatim from `experience` in data.ts.
 */
export function Experience({ entry }: { entry: SectionEntry }) {
  const titleId = `${entry.id}-title`;
  return (
    <section
      id={entry.id}
      aria-labelledby={titleId}
      className="tone-ink relative overflow-x-clip pb-(--gap-l) pt-(--gap-s)"
    >

      {/* ── who, where, when ── */}
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="yellow" />
        <h3 className="t-mega mt-(--sp-5) -ml-[0.04em]">
          <ScrollShift from="5vw" to="-3vw" offset={["start end", "end start"]}>
            {experience.company}
          </ScrollShift>
        </h3>
      </div>

      <div className="grid-page mt-(--sp-7) gap-y-(--sp-7)">
        <div className="col-span-full lg:col-span-4">
          <p className="t-statement">{experience.role}</p>
          <p className="t-voice mt-1 text-muted">{experience.product}</p>
          <p className="t-mono mt-(--sp-4) text-faint">{experience.period}</p>
          <p className="t-mono mt-1 text-faint">{experience.location}</p>
          <p className="t-mono mt-1 text-faint">{experience.via}</p>
        </div>
        <p className="col-span-full text-[clamp(1.5rem,2.6vw,2.75rem)] font-[380] leading-[1.18] tracking-[-0.018em] lg:col-start-6 lg:col-end-13" data-reveal="up">
          {experience.blurb}
        </p>
      </div>

      {/* ── the numbers ── */}
      <div className="relative mt-(--gap-l)">
        <Float y={-60} className="pointer-events-none absolute -left-[10vw] top-[20%] hidden w-[34vw] lg:block">
          <Stone paint="cobalt" shape="c" className="aspect-[5/4] w-full opacity-90" />
        </Float>
        <ul className="grid-page relative gap-y-(--gap-block) lg:gap-y-0" aria-label={COPY.experience.figuresLabel}>
          {experience.impact.map((figure, i) => {
            const spec = FIGURE_PLACES[i % FIGURE_PLACES.length];
            return (
              <li key={figure.label} className={`col-span-full sm:col-span-4 ${spec.place}`}>
                <Float y={spec.drift}>
                  <div data-reveal="up" style={step(i % 3)}>
                    <p className={`${spec.size} whitespace-nowrap ${spec.ink}`}>
                      <Arrowed text={figure.value} className="nums" />
                    </p>
                    <p className="t-body-l mt-(--sp-2) max-w-[16em] text-muted">{figure.label}</p>
                  </div>
                </Float>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── what he did, one area at a time; the receipt lies beside it ── */}
      <div className="grid-page mt-(--gap-l) items-start gap-y-(--gap-block)">
        <div className="col-span-full lg:col-start-1 lg:col-end-9">
          <p className="t-label text-faint">{COPY.experience.areasLabel}</p>
          <p className="t-voice mt-1 text-muted">{COPY.experience.areasHint}</p>

          <div className="mt-(--sp-7) flex flex-col gap-(--sp-6) lg:gap-(--sp-7)">
            {experience.areas.map((area, a) => (
              <details key={area.title} name="experience-areas" className="fold group" open={a === 0}>
                <summary className="flex items-start gap-(--sp-4)">
                  <span className="t-mono w-6 shrink-0 pt-[0.9em] text-faint" aria-hidden="true">
                    {pad2(a + 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="fold-title block text-[clamp(1.9rem,4.4vw,4.75rem)] font-[680] leading-[0.98] tracking-[-0.03em] [font-variation-settings:'wdth'_90]">
                      {area.title}
                    </span>
                    <span className="t-voice mt-(--sp-2) block text-muted">{area.summary}</span>
                  </span>
                  <span className="mt-[0.5em] flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-foreground">
                    <Plus className="fold-mark h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                </summary>
                <div className="pb-(--sp-5) pl-[calc(1.5rem+var(--sp-4))] pr-(--sp-4) pt-(--sp-6)">
                  <ul className="flex flex-col gap-(--sp-5)">
                    {area.points.map((point, i) => (
                      <li key={i} className="flex gap-(--sp-4)">
                        <Stone
                          paint={(["yellow", "coral", "lavender", "cobalt"] as const)[i % 4]}
                          shape="pebble"
                          className="mt-[0.55em] h-2.5 w-3 shrink-0"
                        />
                        <p className="t-body-l max-w-[40em] text-muted">
                          <Rich text={point} />
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="t-mono mt-(--sp-6) text-faint">{area.stack.join(" · ")}</p>
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="col-span-full lg:sticky lg:top-28 lg:col-start-10 lg:col-end-13 lg:mt-(--sp-9)">
          <Receipt />
          <p className="t-hand mt-(--sp-5) hidden -rotate-3 text-[1.05rem] text-accent lg:block">
            {COPY.experience.receipt.hint}
          </p>
        </div>
      </div>

      {/* ── education, quietly ── */}
      <div className="grid-page mt-(--gap-l) gap-y-(--sp-6)">
        <h3 className="t-label col-span-full text-faint lg:col-span-3">{COPY.experience.educationLabel}</h3>
        <ul className="col-span-full flex flex-col gap-(--sp-7) sm:flex-row sm:gap-(--sp-9) lg:col-start-4 lg:col-end-13">
          {education.map((school, i) => (
            <li key={school.place} className="max-w-[24em]" data-reveal="up" style={step(i)}>
              <p className="t-mono text-faint">{school.period}</p>
              <p className="t-h2 mt-(--sp-2)">{school.place}</p>
              <p className="t-body mt-(--sp-2) text-muted">{school.detail}</p>
              <p className="t-voice mt-1 text-accent">{school.aside}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
