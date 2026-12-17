import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { SectionEntry } from "@/lib/sections";
import { site } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { Magnet } from "@/components/motion/Magnet";
import { Constellation } from "./hero/Constellation";
import { HeroDepth, Layer } from "./hero/HeroDepth";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/**
 * The first screen, composed like a magazine cover: the name and a short
 * technical signature at the top left, the constellation of technologies at
 * the top right, and SOFTWARE DEVELOPER across the foot of the screen, a
 * display serif over a heavy grotesk.
 *
 * The headline rises out of clipped masks on load (CSS only, so nothing waits
 * for JavaScript, and it never replays). On scroll each part recedes at its
 * own depth (HeroDepth).
 */
export function Hero({ entry }: { entry: SectionEntry; next?: SectionEntry; status?: string }) {
  const T = COPY.hero;

  return (
    <HeroDepth
      id={entry.id}
      labelledBy="top-title"
      className="hero relative flex flex-col pb-[clamp(1.5rem,4svh,3rem)] pt-[clamp(6.5rem,13svh,8.5rem)] lg:min-h-svh"
    >
      <div className="hero-grid wrap flex-1">
        {/* the name, small, and what the work spans */}
        <Layer depth="meta" className="hero-meta">
          <p className="flex flex-wrap items-center gap-x-(--sp-4) gap-y-(--sp-2)" data-enter="up" style={delay(60)}>
            <span className="text-[0.95rem] font-medium tracking-[-0.01em]">{site.name}</span>
            <span className="hero-rule" aria-hidden="true" />
            <span className="t-mono uppercase tracking-[0.1em] text-faint">
              {T.signature.map((word, i) => (
                <span key={word}>
                  {i > 0 ? <span className="px-[0.6em] opacity-60">·</span> : null}
                  {word}
                </span>
              ))}
            </span>
          </p>
        </Layer>

        {/* the identity: a display serif over a heavy grotesk */}
        <Layer depth="title" as="h1" id="top-title" className="hero-title">
          <span className="sr-only">{site.name}, </span>
          <Layer depth="serif" as="span" className="hl-line hl-serif">
            <span className="hl-mask">
              <span className="hl-in" data-enter="rise" style={delay(160)}>
                {T.headline.serif}
              </span>
            </span>
          </Layer>{" "}
          <Layer depth="grotesk" as="span" className="hl-line hl-grotesk">
            <span className="hl-mask">
              <span className="hl-in" data-enter="rise" style={delay(320)}>
                {T.headline.grotesk}
                <span className="hl-dot">.</span>
              </span>
            </span>
          </Layer>
        </Layer>

        {/* what the work is, and the two ways on */}
        <Layer depth="lede" className="hero-lede">
          <div data-enter="up" style={delay(760)}>
            <p className="t-body-l max-w-[25em] text-muted">{T.description}</p>
            <p className="mt-(--sp-6) flex flex-wrap items-center gap-x-(--sp-7) gap-y-(--sp-3)">
              <Magnet max={7} radius={40}>
                <a href="#work" className="u-link t-label inline-flex items-center gap-2">
                  {T.explore}
                  <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="down" aria-hidden="true" />
                </a>
              </Magnet>
              <Magnet max={7} radius={40}>
                <a href="#contact" className="u-link t-label inline-flex items-center gap-2">
                  {T.contact}
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
                </a>
              </Magnet>
            </p>
          </div>
        </Layer>

        {/* the technologies, farthest back */}
        <Layer depth="stars" className="hero-stars">
          <Constellation />
        </Layer>
      </div>
    </HeroDepth>
  );
}
