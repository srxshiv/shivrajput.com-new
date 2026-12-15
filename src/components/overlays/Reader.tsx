"use client";

import { Suspense, lazy, useState } from "react";
import type { Post } from "@/lib/types";
import { COPY } from "@/lib/copy";

const MarkdownBody = lazy(() => import("./MarkdownBody"));

export function ReaderBar({ post }: { post: Post }) {
  return (
    <>
      <span className="t-mono shrink-0 text-faint">{post.dateLabel}</span>
      <span className="t-label min-w-0 truncate">{post.title}</span>
    </>
  );
}

/** One article, centred at a reading width, with the serif taking over the text. */
export function Reader({ post, titleId }: { post: Post; titleId: string }) {
  const [coverFailed, setCoverFailed] = useState(false);
  return (
    <article className="mx-auto max-w-[calc(64ch+var(--sp-9))] px-(--sp-4) pb-(--sp-9) pt-(--sp-7) sm:px-(--sp-6)">
      <p className="t-mono text-faint">
        <time dateTime={post.dateISO}>{post.dateLabel}</time> · {COPY.overlays.readTime(post.readMinutes)}
      </p>
      <h2 id={titleId} className="t-display-l mt-(--sp-3) text-balance">
        {post.title}
      </h2>
      {post.imageUrl && !coverFailed && (
        // a plain <img>: /admin accepts a cover from any host
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.imageUrl}
          alt=""
          onError={() => setCoverFailed(true)}
          className="mt-(--sp-7) w-full rounded-md"
        />
      )}
      <div className="mt-(--sp-7)">
        <Suspense fallback={<p className="t-voice text-muted">…</p>}>
          <MarkdownBody source={post.body} />
        </Suspense>
      </div>
    </article>
  );
}
