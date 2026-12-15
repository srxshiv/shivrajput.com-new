import type { CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { site } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { LocalClock } from "@/components/ui/LocalClock";
import { Note } from "@/components/ui/Note";
import { Lines } from "@/components/motion/Lines";
import { ScrollShift } from "@/components/motion/ScrollShift";
import { Cairn } from "./hero/Cairn";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/** "A. B." → ["A.", "B."]; a single sentence comes back alone. */
function sentences(text: string): [string, string] {
  const cut = text.indexOf(". ");
  return cut === -1 ? [text, ""] : [text.slice(0, cut + 1), text.slice(cut + 2)];
}

/**
 * The first screen. One line in his own words, set as large as the screen
 * allows, and a cairn: four stones balanced on one another, which is both
 * where he is from (the hills) and what he does (the whole stack).
 *
 * Only the essentials are here; the rest is one scroll away. Everything
 * arrives with CSS, so nothing waits for JavaScript.
 */
export function Hero({
  entry,
  next,
  status,
}: {
  entry: SectionEntry;
  next?: SectionEntry;
  status: string;
}) {
  const headline = site.headline.trim();
  const tail = COPY.hero.turnTail;
  const hasTail = headline.toLowerCase().endsWith(tail.toLowerCase());
  const lead = hasTail ? headline.slice(0, headline.length - tail.length).trim() : headline;
  const words = lead.split(/\s+/);
  /* the lead breaks before its last word: "I don't pick / problems" */
  const first = words.length > 2 ? words.slice(0, -1).join(" ") : lead;
  const second = words.length > 2 ? words[words.length - 1] : "";
  const [intro, now] = sentences(site.intro);

  return (
    <section
      id={entry.id}
      aria-labelledby="top-title"
      className="relative flex flex-col overflow-x-clip pt-[clamp(6rem,13svh,8.5rem)] lg:min-h-svh"
    >
      <div className="wrap flex flex-1 flex-col">
        <h1 id="top-title" className="t-statement" data-enter="up">
          <span className="font-[640]">{site.name}</span>
          <span className="sr-only">, </span>
          <span className="text-muted"> — {site.role}</span>
        </h1>

        <div className="relative mt-(--sp-5) lg:mt-(--sp-6)">
          <Lines
            as="p"
            mode="enter"
            className="relative z-[2] text-[clamp(3.35rem,min(11.8vw,18.6svh),14rem)] font-[780] leading-[0.86] tracking-[-0.05em] [font-variation-settings:'wdth'_80]"
            lines={
              hasTail
                ? [
                    {
                      key: "a",
                      content: (
                        <ScrollShift target="page" from="0vw" to="-4vw" rest="0vw">
                          {first}
                        </ScrollShift>
                      ),
                    },
                    ...(second ? [{ key: "b", content: second }] : []),
                    {
                      key: "c",
                      content: (
                        <ScrollShift target="page" from="0vw" to="5vw" rest="0vw">
                          <span className="t-turn text-accent">{headline.slice(headline.length - tail.length)}</span>
                        </ScrollShift>
                      ),
                    },
                  ]
                : [{ key: "a", content: headline }]
            }
          />

          <Note
            enter
            stroke="arrow"
            arrow="down-right"
            rotate={-4}
            className="absolute right-[26vw] top-[-9%] z-[3] hidden max-w-[17ch] lg:block"
          >
            {COPY.hero.note}
          </Note>

          {/* the stack, as a cairn */}
          <Cairn
            labels={COPY.hero.stones}
            className="pointer-events-none relative z-[1] -mt-[6vw] ml-auto aspect-[4/5] w-[62vw] max-w-[330px] sm:absolute sm:-right-[1vw] sm:bottom-[-14%] sm:mt-0 sm:w-[min(34vw,56svh)] sm:max-w-none lg:bottom-[-30%] lg:right-[1vw] lg:w-[min(33vw,66svh)]"
          />
        </div>

        {/* under the headline: one sentence, where and when, and the way on */}
        <div
          className="mt-(--sp-7) flex max-w-[44rem] flex-col gap-(--sp-4) pb-(--sp-6) sm:mt-(--sp-9) lg:mt-auto lg:w-[52%] lg:max-w-none lg:pt-(--sp-7)"
          data-enter="up"
          style={delay(450)}
        >
          <p className="t-body-l text-muted">{intro}</p>
          <div className="flex flex-wrap items-center gap-x-(--sp-5) gap-y-2">
            <p className="t-label text-faint">
              {site.location} · <LocalClock />
            </p>
            {(status.trim() || now) && <p className="t-voice text-muted">{status.trim() || now}</p>}
            {next && (
              <a
                href={`#${next.id}`}
                className="t-label ml-auto hidden items-center gap-2 text-muted hover:text-foreground lg:inline-flex"
              >
                <ArrowDown className="u-nudge h-3.5 w-3.5" strokeWidth={2} data-dir="down" aria-hidden="true" />
                {COPY.hero.scroll}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
