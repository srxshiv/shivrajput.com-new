"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * An article's markdown, set for reading. Loaded only when an article is
 * opened, so the markdown parser never ships with the page itself. Raw HTML
 * in the source is not rendered.
 */
export default function MarkdownBody({ source }: { source: string }) {
  return (
    <div className="md-body prose max-w-[64ch] font-serif text-[clamp(1.0625rem,1rem+0.3vw,1.25rem)] leading-[1.75]">
      <Markdown remarkPlugins={[remarkGfm]}>{source}</Markdown>
    </div>
  );
}
