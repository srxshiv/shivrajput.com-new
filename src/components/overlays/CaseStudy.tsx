"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Project } from "@/lib/types";
import { COPY } from "@/lib/copy";
import { pad2 } from "@/lib/format";
import { plateFor } from "@/lib/plates";
import { track } from "@/lib/track";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Stone, type Paint } from "@/components/ui/Stone";

const T = COPY.overlays;
const host = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, "").replace(/\.git$/, "").replace(/\/$/, "");

/** What sits in the sheet's sticky bar: position, title, and the way to the neighbours. */
export function CaseStudyBar({
  project,
  position,
  total,
  onPrevious,
  onNext,
}: {
  project: Project;
  /** 1-based position in Selected work (MedikZo is 01) */
  position: number;
  total: number;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  return (
    <>
      <span className="t-mono shrink-0 text-faint">
        {pad2(position)} / {pad2(total)}
      </span>
      <span className="t-label min-w-0 truncate">{project.title}</span>
      <span className="t-mono hidden shrink-0 text-faint sm:inline">{project.year}</span>
      <span className="ml-auto flex shrink-0 items-center gap-1">
        <button type="button" onClick={onPrevious} disabled={!onPrevious} aria-label={T.previousProject} className="icon-button disabled:opacity-35">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" onClick={onNext} disabled={!onNext} aria-label={T.nextProject} className="icon-button disabled:opacity-35">
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </span>
    </>
  );
}

/* the label of each kind of story item gets its own paint */
const KIND_PAINT: Record<string, Paint> = {
  challenge: "coral",
  decision: "cobalt",
  feature: "lavender",
  metric: "yellow",
  quirk: "coral",
};

/**
 * The full breakdown of one project: everything stored for it in /admin, in
 * the order it was written. The page already showed the essentials; this is
 * for the reader who wants the reasoning.
 */
export function CaseStudy({
  project,
  titleId,
  paint,
  next,
  onNext,
}: {
  project: Project;
  titleId: string;
  /** the colour this project wears on the page */
  paint: Paint;
  next?: Project;
  onNext?: () => void;
}) {
  const layout = plateFor(project.slug);
  return (
    <article className="px-(--sp-5) pb-(--sp-9) pt-(--sp-8) sm:px-(--sp-7) lg:px-(--sp-9)">
      <p className="t-mono text-faint">{project.year}</p>
      <h2 id={titleId} className="t-display-l mt-(--sp-2)">
        {project.title}
      </h2>
      <p className="t-statement mt-(--sp-4) max-w-[26em] text-muted">{project.summary}</p>

      {(project.live || project.github) && (
        <p className="mt-(--sp-6) flex flex-wrap gap-x-(--sp-6) gap-y-(--sp-3)">
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("project_live_click", { slug: project.slug })}
              className="u-link t-label inline-flex items-center gap-1.5"
            >
              {host(project.live)}
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
            </a>
          )}
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("project_source_click", { slug: project.slug })}
              className="u-link t-label inline-flex items-center gap-1.5 text-muted"
            >
              {T.rows.source}
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
            </a>
          )}
        </p>
      )}

      {project.image && (
        <div className="relative mt-(--sp-8)">
          <Stone paint={paint} shape="c" className="absolute -right-[6%] -top-[9%] h-[58%] w-[46%]" />
          <div
            className={`shadow-lift relative w-full overflow-hidden rounded-md ${layout.mat === "dark" ? "bg-mat-dark" : "bg-mat-light"}`}
            style={{ aspectRatio: layout.naturalRatio }}
          >
            <RemoteImage
              src={project.image}
              alt={COPY.work.imageAlt(project.title, project.summary)}
              fill
              sizes="(min-width: 1024px) 860px, 100vw"
              style={{ objectFit: "contain" }}
            />
          </div>
        </div>
      )}

      <p className="t-body-l mt-(--sp-8) max-w-[62ch]">{project.detail}</p>
      {project.stack.length > 0 && <p className="t-mono mt-(--sp-5) text-muted">{project.stack.join(" · ")}</p>}

      {project.story.length > 0 && (
        <div className="mt-(--sp-9) flex flex-col gap-(--sp-8)">
          {project.story.map((item, i) => (
            <section key={`${item.kind}-${i}`} className="max-w-[62ch]">
              <p className="t-label flex items-center gap-(--sp-3) text-muted">
                <Stone paint={KIND_PAINT[item.kind] ?? "cobalt"} shape="pebble" className="h-2.5 w-3 -rotate-12" />
                {COPY.work.labels[item.kind]}
              </p>
              {item.kind === "quirk" ? (
                <p className="t-voice mt-(--sp-3) text-[1.5rem] leading-snug text-pencil">{item.body}</p>
              ) : (
                <>
                  <h3 className={`mt-(--sp-3) ${item.kind === "metric" ? "t-lede" : "t-h2"}`}>{item.title}</h3>
                  <p className="t-body-l mt-(--sp-3) text-muted">{item.body}</p>
                </>
              )}
            </section>
          ))}
        </div>
      )}

      {next && onNext && (
        <button type="button" onClick={onNext} className="group mt-(--gap-s) block w-full cursor-pointer text-left">
          <span className="t-label flex items-center gap-2 text-faint">
            {T.nextProject}
            <ArrowRight className="u-nudge h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="t-display-l mt-(--sp-2) block transition-colors duration-(--d-state) group-hover:text-accent">
            {next.title}
          </span>
        </button>
      )}
    </article>
  );
}
