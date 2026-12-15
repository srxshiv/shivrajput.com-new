import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { site } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { Lines } from "@/components/motion/Lines";
import { Constellation } from "./hero/Constellation";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/**
 * The first screen: SOFTWARE DEVELOPER, set as large as the screen allows,
 * with the name as a small signature above it, one line of description, two
 * quiet links, and the technologies as a constellation. Everything arrives
 * with CSS, so nothing waits for JavaScript.
 */
export function Hero({ entry }: { entry: SectionEntry; next?: SectionEntry; status?: string }) {
  const [first, second] = COPY.hero.headline;
  return (
    <section
      id={entry.id}
      aria-labelledby="top-title"
      className="relative flex flex-col overflow-x-clip pt-[clamp(6.5rem,14svh,9rem)] lg:min-h-svh"
    >
      <div className="wrap flex flex-1 flex-col">
        {/* the name: a signature, not a headline */}
        <p className="t-label tracking-[0.24em] text-muted" data-enter="up">
          {site.name}
        </p>

        {/* the identity on the left, the technologies beside it */}
        <div className="mt-(--sp-7) grid flex-1 items-center gap-x-[clamp(2rem,4vw,5rem)] gap-y-(--sp-8) lg:mt-0 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
          <div>
            <h1 id="top-title" className="sr-only">
              {site.name}, {first} {second}
            </h1>
            <Lines
              as="p"
              mode="enter"
              className="font-serif text-[clamp(3.3rem,min(13.6vw,20svh),6rem)] font-normal uppercase leading-[0.86] tracking-[-0.035em] lg:text-[clamp(5rem,min(9.1vw,18svh),12rem)]"
              lines={[
                { key: "a", content: first },
                { key: "b", content: second },
              ]}
            />
          </div>
          <div className="w-full max-w-[560px] justify-self-end lg:max-w-none" data-enter="up" style={delay(500)}>
            <Constellation />
          </div>
        </div>

        {/* one line about the work, and the two ways on */}
        <div
          className="mt-(--sp-7) flex flex-col gap-(--sp-6) pb-(--sp-8) sm:flex-row sm:items-end sm:justify-between lg:mt-(--sp-6)"
          data-enter="up"
          style={delay(400)}
        >
          <p className="t-body-l max-w-[28em] text-muted">{COPY.hero.description}</p>
          <p className="flex shrink-0 flex-wrap items-center gap-x-(--sp-7) gap-y-(--sp-3)">
            <a href="#work" className="u-link t-label inline-flex items-center gap-2">
              {COPY.hero.explore}
              <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="down" aria-hidden="true" />
            </a>
            <a href="#contact" className="u-link t-label inline-flex items-center gap-2">
              {COPY.hero.contact}
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
