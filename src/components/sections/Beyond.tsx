import type { CSSProperties } from "react";
import type { SectionEntry, Visibility } from "@/lib/sections";
import type { Memory, SiteSettings } from "@/lib/types";
import { hobbyTree, lifeline, shelf, story, type LifeEvent, type ShelfItem } from "@/lib/human-data";
import { COPY } from "@/lib/copy";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Stone, type Paint } from "@/components/ui/Stone";
import { Draggable } from "@/components/motion/Draggable";
import { Float } from "@/components/motion/Float";
import { Sky } from "./beyond/Sky";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/* win: a cobalt stone · start: a yellow one · faceplant: a coral cross */
function Marker({ kind, className = "" }: { kind: LifeEvent["kind"]; className?: string }) {
  if (kind === "fail") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" className={`shrink-0 text-coral ${className}`} aria-hidden="true">
        <path d="M2.5 2.5l11 11M13.5 2.5l-11 11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  return (
    <Stone
      paint={kind === "win" ? "cobalt" : "yellow"}
      shape="pebble"
      className={`h-3.5 w-4 shrink-0 -rotate-12 ${className}`}
    />
  );
}

function ShelfGroup({ label, items }: { label: string; items: ShelfItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="col-span-full sm:col-span-4 lg:col-span-3">
      <h4 className="t-label text-faint">{label}</h4>
      <ul className="mt-(--sp-4) flex flex-col gap-(--sp-4)">
        {items.map((item) => (
          <li key={item.title}>
            <p className="t-statement">{item.title}</p>
            {item.note && <p className="t-voice text-muted">{item.note}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* the backs of the prints: one paint each, a tilt, a drift */
const CARD_PAINTS = ["bg-ivory text-ink", "bg-lavender text-ink", "bg-yellow text-ink", "bg-ivory text-ink", "bg-cobalt text-ivory"];
const INTEREST_PAINTS: Paint[] = ["coral", "cobalt", "yellow", "lavender"];

/**
 * The personal pages, on peach: the human behind the code. A story, a clock
 * showing the sky over Dehradun, the anti-resume (wins and faceplants, told
 * honestly), what he is into, and a pile of memories you can pick up. Each
 * block obeys its own switch in /admin → Site. Nothing here is invented, and
 * the shelf stays hidden until Shiv fills it in.
 */
export function Beyond({
  entry,
  show,
  memories,
  obsession,
}: {
  entry: SectionEntry;
  show: Visibility["beyond"];
  memories: Memory[];
  obsession: SiteSettings["obsession"];
}) {
  const hasPhoto = memories.some((memory) => memory.imageUrl);
  const hasShelf = Object.values(shelf).some((items) => items.length > 0);
  const legend: LifeEvent["kind"][] = ["win", "start", "fail"];
  const titleId = `${entry.id}-title`;
  /* "this is the part without KPIs. welcome." → the last word gets the colour */
  const subWords = story.sub.trim().split(" ");
  const subLast = subWords.pop() ?? "";

  return (
    <section
      id={entry.id}
      aria-labelledby={titleId}
      className="tone-peach relative overflow-x-clip pb-(--gap-l) pt-(--gap-s)"
    >
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="coral" />
      </div>

      {/* ── 1. the story ── */}
      {show.story && (
        <div className="grid-page mt-(--sp-7) gap-y-(--gap-block)">
          <h3 className="col-span-full text-[clamp(2.75rem,8.2vw,9.5rem)] leading-[0.92] tracking-[-0.035em] lg:col-span-11" data-reveal="up">
            <span className="t-turn">{subWords.join(" ")} </span>
            <span className="t-turn text-coral">{subLast}</span>
          </h3>

          <div className="col-span-full lg:col-start-2 lg:col-end-8">
            {story.paragraphs.map((paragraph, i) => (
              <p key={i} className="t-reading mb-[1.1em]" data-reveal="up" style={step(i)}>
                {paragraph}
              </p>
            ))}
          </div>

          <aside className="col-span-full flex flex-wrap items-start gap-(--sp-7) lg:col-start-9 lg:col-end-13 lg:flex-col lg:gap-(--sp-8)">
            <Float y={34}>
              <Sky />
            </Float>
            {obsession.title.trim() && (
              <Float y={-20}>
                <div className="tone-paper u-slip shadow-slip max-w-[19rem] p-(--sp-5)" style={{ "--tilt": "-3deg" } as CSSProperties} data-reveal="up">
                  <p className="t-label text-faint">{COPY.beyond.obsessionLabel}</p>
                  <p className="t-statement mt-(--sp-2)">{obsession.title}</p>
                  {obsession.note.trim() && <p className="t-voice mt-(--sp-2) text-muted">{obsession.note}</p>}
                </div>
              </Float>
            )}
            {COPY.beyond.vitals.map((line) => (
              <p key={line} className="t-hand rotate-2 text-accent">
                {line}
              </p>
            ))}
          </aside>
        </div>
      )}

      {/* ── 2. the anti-resume: wins step right, faceplants step left ── */}
      {show.lifeline && (
        <div className="mt-(--gap-l)">
          <div className="wrap">
            <h3 className="text-[clamp(2.75rem,7.4vw,8.5rem)] leading-[0.92] tracking-[-0.035em]" data-reveal="up">
              <span className="t-turn">{COPY.beyond.lifeline.title}</span>
            </h3>
            <ul className="t-label mt-(--sp-5) flex flex-wrap gap-x-(--sp-6) gap-y-2 text-muted">
              {legend.map((kind) => (
                <li key={kind} className="flex items-center gap-2">
                  <Marker kind={kind} />
                  {COPY.beyond.lifeline.legend[kind]}
                </li>
              ))}
            </ul>
          </div>

          <ol className="grid-page mt-(--gap-s) gap-y-(--sp-9) lg:gap-y-[clamp(5rem,9vw,8.5rem)]">
            {lifeline.map((event, i) => {
              const left = event.kind === "fail";
              return (
                <li
                  key={`${event.year}-${event.title}`}
                  className={`relative col-span-full ${
                    left ? "lg:col-start-1 lg:col-end-6" : i % 2 ? "lg:col-start-7 lg:col-end-12" : "lg:col-start-6 lg:col-end-11"
                  }`}
                >
                  {/* the year, huge and faint, behind the entry */}
                  <span
                    className="t-figure pointer-events-none absolute -top-[0.5em] left-[-0.06em] -z-0 select-none text-[clamp(3.5rem,7.6vw,8rem)] text-surface-2"
                    aria-hidden="true"
                  >
                    {event.year}
                  </span>
                  <div className="relative" data-reveal="up" style={step(i % 3)}>
                    <p className="t-mono flex items-center gap-(--sp-3) text-muted">
                      <Marker kind={event.kind} />
                      {event.year}
                      <span className="sr-only">: {COPY.beyond.lifeline.legend[event.kind]}</span>
                    </p>
                    <p className="t-statement mt-(--sp-2) font-[600]">{event.title}</p>
                    <p className="t-body-l mt-(--sp-2) max-w-[30em] text-muted">{event.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* ── 3. interests ── */}
      {show.hobbies && (
        <div className="grid-page mt-(--gap-l) gap-y-(--sp-7)">
          <div className="col-span-full lg:col-span-4">
            <p className="t-label text-faint">{COPY.beyond.interestsLabel}</p>
            <h3 className="mt-(--sp-3) text-[clamp(2.75rem,6.4vw,7rem)] leading-[0.92] tracking-[-0.035em]">
              <span className="t-turn text-accent">{hobbyTree.center.label}</span>
            </h3>
            <p className="t-voice mt-(--sp-3) max-w-[18em] text-muted">{hobbyTree.center.note}</p>
          </div>
          <dl className="col-span-full grid gap-x-(--sp-8) gap-y-(--sp-7) sm:grid-cols-2 lg:col-start-6 lg:col-end-13">
            {hobbyTree.nodes.map((node, i) => (
              <div key={node.id} className={i % 2 ? "sm:mt-(--sp-7)" : ""} data-reveal="up" style={step(i % 2)}>
                <dt className="t-h2 flex items-baseline gap-(--sp-3)">
                  <Stone paint={INTEREST_PAINTS[i % INTEREST_PAINTS.length]} shape="pebble" className="h-3.5 w-4 shrink-0 -translate-y-[0.12em]" />
                  {node.label}
                </dt>
                <dd className="t-voice mt-(--sp-2) max-w-[20em] pl-[calc(1rem+var(--sp-3))] text-muted">{node.note}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* ── 4. memories: a loose pile. photographs, or the backs of ones not taken yet ── */}
      {show.memories && memories.length > 0 && (
        <div className="mt-(--gap-l)">
          <div className="wrap flex flex-wrap items-baseline gap-x-(--sp-5)">
            <p className="t-label text-faint">{COPY.beyond.memoriesLabel}</p>
            <p className="t-voice hidden text-muted lg:block">{COPY.beyond.memoriesHint}</p>
          </div>
          <ul className="wrap mt-(--sp-7) grid grid-cols-2 gap-(--sp-4) sm:flex sm:flex-wrap sm:justify-center sm:gap-0 lg:justify-start lg:pl-[8vw]">
            {memories.map((memory, i) => (
              <li
                key={memory.id}
                className={`relative sm:-ml-3 sm:w-[clamp(170px,17vw,250px)] sm:first:ml-0 sm:hover:z-[2] ${i % 2 ? "sm:mt-(--sp-7)" : ""}`}
                data-reveal="up"
                style={step(i)}
              >
                <Draggable>
                  <figure
                    className={`u-slip shadow-lift ${memory.imageUrl ? "tone-paper p-2.5" : CARD_PAINTS[i % CARD_PAINTS.length]}`}
                    style={{ "--tilt": `${memory.rotation}deg` } as CSSProperties}
                  >
                    {memory.imageUrl ? (
                      <>
                        <div className="aspect-[4/5] overflow-hidden bg-surface-2">
                          {/* a plain <img>: /admin accepts a photo from any host */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={memory.imageUrl}
                            alt={memory.caption}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <figcaption className="t-caption px-1 pb-1 pt-2 text-muted">{memory.caption}</figcaption>
                      </>
                    ) : (
                      <figcaption className="flex aspect-[4/5] items-center justify-center px-(--sp-5) py-(--sp-4) text-center">
                        <span className="t-hand text-[clamp(1rem,1.25vw,1.3rem)] leading-[1.7]">{memory.caption}</span>
                      </figcaption>
                    )}
                  </figure>
                </Draggable>
              </li>
            ))}
          </ul>
          {!hasPhoto && (
            <div className="wrap mt-(--sp-8)">
              <p className="t-hand -rotate-2 text-accent lg:ml-[8vw]" data-reveal="pencil">
                {COPY.beyond.noPhotos}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── 5. the shelf: renders only what has been filled in ── */}
      {hasShelf && (
        <div className="grid-page mt-(--gap-l) gap-y-(--sp-7)">
          <ShelfGroup label={COPY.beyond.shelf.reading} items={shelf.reading} />
          <ShelfGroup label={COPY.beyond.shelf.watching} items={shelf.watching} />
          <ShelfGroup label={COPY.beyond.shelf.training} items={shelf.training} />
          <ShelfGroup label={COPY.beyond.shelf.photographing} items={shelf.photographing} />
        </div>
      )}
    </section>
  );
}
