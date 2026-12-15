import { Fragment, type CSSProperties } from "react";
import { Plus } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { letter } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Rich } from "@/components/ui/Rich";
import { Stone, type Paint } from "@/components/ui/Stone";
import { Float } from "@/components/motion/Float";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/** "…by stack: whatever the product needs, I learn it…" → "Whatever the product needs, I learn it…" */
function statementFrom(paragraph: string): string {
  const cut = paragraph.lastIndexOf(": ");
  const tail = cut === -1 ? paragraph : paragraph.slice(cut + 2);
  return tail.charAt(0).toUpperCase() + tail.slice(1);
}

/* each of the three verbs gets its own treatment */
function Verb({ word, index }: { word: string; index: number }) {
  if (index === 0) return <span className="t-turn text-cobalt">{word}</span>;
  if (index === 1) return <span className="t-turn text-coral">{word}</span>;
  return (
    <span className="relative isolate inline-block text-ink">
      <Stone paint="yellow" shape="b" className="absolute -inset-x-[0.16em] bottom-[0.02em] top-[0.2em] -z-10 -rotate-2" />
      {word}
    </span>
  );
}

const FACT_PAINTS: Paint[] = ["cobalt", "coral", "lavender", "yellow"];
/* where each fact sits and how fast it drifts: deliberately uneven */
const FACT_PLACES = [
  { className: "lg:ml-0", y: 26, tilt: -2 },
  { className: "lg:ml-[18%]", y: 44, tilt: 1.5 },
  { className: "lg:ml-[4%]", y: 18, tilt: -1 },
  { className: "lg:ml-[26%]", y: 52, tilt: 2 },
];

/**
 * The person behind the title. One large statement in his own words, the
 * ten-second version scattered beside it like notes on a desk, and the
 * letter itself: the first paragraph in the open, the rest a click away.
 */
export function About({ entry }: { entry: SectionEntry }) {
  const [opening, first, ...rest] = letter.paragraphs;
  const statement = statementFrom(opening);
  const verbs = COPY.about.verbs as readonly string[];
  const parts = statement.split(new RegExp(`\\b(${verbs.join("|")})\\b`, "g"));
  const titleId = `${entry.id}-title`;

  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative overflow-x-clip pt-(--gap-l)">
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="yellow" />

        <p
          className="mt-(--sp-7) max-w-[13.5em] text-[clamp(2.4rem,6.9vw,8rem)] font-[720] leading-[0.95] tracking-[-0.04em] [font-variation-settings:'wdth'_86]"
          data-reveal="up"
        >
          {parts.map((part, i) => {
            const verb = verbs.indexOf(part);
            return verb === -1 ? <Fragment key={i}>{part}</Fragment> : <Verb key={i} word={part} index={verb} />;
          })}
        </p>
      </div>

      <div className="grid-page mt-(--gap-s) gap-y-(--gap-block)">
        {/* a large quiet shape leaving the page on the right */}
        <Float y={-70} className="pointer-events-none absolute -right-[14vw] top-[8%] -z-10 hidden w-[42vw] sm:block">
          <Stone paint="lavender" shape="c" className="aspect-[5/4] w-full opacity-70" />
        </Float>

        {/* the ten-second version, as loose notes */}
        <div className="col-span-full lg:col-span-5">
          <p className="t-voice text-muted" data-reveal="up">
            {letter.postscript.lead}
          </p>
          <ul className="mt-(--sp-6) flex flex-col gap-(--sp-6) lg:gap-(--sp-8)">
            {letter.postscript.items.map((item, i) => {
              const place = FACT_PLACES[i % FACT_PLACES.length];
              return (
                <li key={item} className={place.className}>
                  <Float y={place.y}>
                    <div
                      className="flex max-w-[19em] items-start gap-(--sp-4)"
                      style={{ rotate: `${place.tilt}deg` }}
                      data-reveal="up"
                    >
                      <Stone
                        paint={FACT_PAINTS[i % FACT_PAINTS.length]}
                        shape={i % 2 ? "pebble" : "b"}
                        className="mt-[0.3em] h-5 w-6 shrink-0"
                      />
                      <span className="t-statement">{item}</span>
                    </div>
                  </Float>
                </li>
              );
            })}
          </ul>
        </div>

        {/* the letter */}
        <div className="col-span-full sm:col-start-2 sm:col-end-9 lg:col-start-7 lg:col-end-12">
          <p className="t-voice text-muted" data-reveal="up">
            {letter.greeting}
          </p>
          <p className="t-body-l mt-(--sp-4)" data-reveal="up">
            <Rich text={first} />
          </p>

          {rest.length > 0 && (
            <details className="fold mt-(--sp-5)">
              <summary className="t-label inline-flex items-center gap-(--sp-3) text-accent">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-background">
                  <Plus className="fold-mark h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="fold-closed">{COPY.about.more}</span>
                <span className="fold-opened">{COPY.about.less}</span>
              </summary>
              <div className="pt-(--sp-5)">
                {rest.map((paragraph, i) => (
                  <p key={i} className="t-body-l mb-[1.1em] text-muted" style={step(i)}>
                    <Rich text={paragraph} />
                  </p>
                ))}
              </div>
            </details>
          )}

          <p className="t-voice mt-(--sp-7)" data-reveal="up">
            {letter.signoff} <span className="t-hand ml-2 text-[1.6em] text-accent">{letter.signature}</span>
          </p>

          <Float y={30} className="mt-(--sp-8) lg:ml-[30%]">
            <p className="t-hand max-w-[17ch] -rotate-3 text-coral" data-reveal="pencil">
              {COPY.about.footnote}
            </p>
          </Float>
        </div>
      </div>
    </section>
  );
}
