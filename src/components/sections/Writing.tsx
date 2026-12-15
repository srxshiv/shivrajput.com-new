import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { SectionEntry, Visibility } from "@/lib/sections";
import type { GuestNote, Post, Video } from "@/lib/types";
import { COPY } from "@/lib/copy";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { OverlayLink } from "@/components/ui/OverlayLink";
import { Stone } from "@/components/ui/Stone";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { Float } from "@/components/motion/Float";
import { Guestbook } from "./writing/Guestbook";

/**
 * Writing, set like a magazine's contents page: the newest title large enough
 * to read from across the room, older ones beneath it, videos if there are
 * any. Then the guestbook. With no posts and no videos the section is just
 * the guestbook.
 */
export function Writing({
  entry,
  show,
  posts,
  videos,
  notes,
}: {
  entry: SectionEntry;
  show: Visibility["writing"];
  posts: Post[];
  videos: Video[];
  notes: GuestNote[];
}) {
  const [lead, ...older] = show.posts ? posts : [];
  const hasWriting = show.posts || show.videos;
  const titleId = `${entry.id}-title`;

  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative overflow-x-clip pb-(--gap-l) pt-(--gap-s)">
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="lavender" />
        {hasWriting && (
          <p className="t-voice mt-(--sp-4) text-muted" data-reveal="up">
            {COPY.writing.kicker}
          </p>
        )}
      </div>

      {lead && (
        <article className="grid-page mt-(--sp-8) gap-y-(--sp-6)">
          <Float y={-50} className="pointer-events-none absolute right-[4vw] top-[-12%] -z-0 hidden w-[24vw] lg:block">
            <Stone paint="lavender" shape="d" className="aspect-square w-full" />
          </Float>
          <h3 className="relative col-span-full lg:col-span-11">
            <OverlayLink kind="post" slug={lead.slug} className="group/title block">
              <span
                className="block text-balance text-[clamp(2.6rem,7.6vw,9rem)] font-[740] leading-[0.92] tracking-[-0.04em] transition-[color,translate] duration-(--d-state) ease-(--ease-ui) [font-variation-settings:'wdth'_86] group-hover/title:translate-x-3 group-hover/title:text-accent group-focus-visible/title:text-accent"
                data-reveal="up"
              >
                {lead.title}
              </span>
            </OverlayLink>
          </h3>
          <p className="t-mono relative col-span-full text-faint lg:col-span-3 lg:pt-2">
            <time dateTime={lead.dateISO}>{lead.dateLabel}</time>
            <span className="block">{COPY.writing.readTime(lead.readMinutes)}</span>
            <span className="t-voice mt-(--sp-3) block text-muted">{COPY.writing.count(posts.length)}</span>
          </p>
          <div className="relative col-span-full lg:col-start-5 lg:col-end-10">
            <p className="t-statement text-muted" data-reveal="up">
              {lead.excerpt}
            </p>
            <OverlayLink
              kind="post"
              slug={lead.slug}
              className="btn t-label mt-(--sp-6)"
              data-variant="accent"
              aria-label={`${COPY.writing.read}: ${lead.title}`}
            >
              <span className="btn-face">
                {COPY.writing.read}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="btn-wipe" aria-hidden="true">
                {COPY.writing.read}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </span>
            </OverlayLink>
          </div>
        </article>
      )}

      {older.length > 0 && (
        <ul className="wrap mt-(--gap-s) flex flex-col gap-(--sp-7)">
          {older.map((post) => (
            <li key={post.id} data-reveal="up">
              <OverlayLink kind="post" slug={post.slug} className="group/post block">
                <time dateTime={post.dateISO} className="t-mono text-faint">
                  {post.dateLabel}
                </time>
                <span className="t-display-l mt-1 block transition-[color,translate] duration-(--d-state) group-hover/post:translate-x-3 group-hover/post:text-accent">
                  {post.title}
                </span>
              </OverlayLink>
            </li>
          ))}
        </ul>
      )}

      {show.videos && (
        <div className="wrap mt-(--gap-s)">
          <h3 className="t-label text-faint">{COPY.writing.videosLabel}</h3>
          <ul className="mt-(--sp-5) flex flex-col gap-(--sp-6)">
            {videos.map((video) => (
              <li key={video.id} data-reveal="up">
                <TrackedLink href={video.url} external event="video_click" data={{ title: video.title }} className="group/video block">
                  <span className="t-h2 inline-flex items-baseline gap-(--sp-3) transition-colors duration-(--d-state) group-hover/video:text-accent">
                    {video.title}
                    <ArrowUpRight className="u-nudge h-5 w-5 shrink-0" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
                  </span>
                  {(video.note || video.dateLabel) && (
                    <span className="t-voice mt-1 block text-muted">
                      {[video.dateLabel, video.note].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </TrackedLink>
              </li>
            ))}
          </ul>
        </div>
      )}

      {show.notes && (
        <div className={hasWriting ? "mt-(--gap-l)" : "mt-(--sp-8)"}>
          <Guestbook initial={notes} />
        </div>
      )}
    </section>
  );
}
