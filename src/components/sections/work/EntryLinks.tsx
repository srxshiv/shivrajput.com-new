"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import type { ShowcaseItem } from "@/lib/showcase";
import { COPY } from "@/lib/copy";
import { OverlayLink } from "@/components/ui/OverlayLink";
import { track } from "@/lib/track";

/**
 * Wraps a project's title so that clicking it goes where the project leads:
 * its case study (opened over the page), or for MedikZo the Experience
 * section. A project with nowhere to go is left as plain text.
 */
export function TitleLink({
  item,
  className,
  children,
}: {
  item: ShowcaseItem;
  className?: string;
  children: ReactNode;
}) {
  if (!item.target) return <span className={className}>{children}</span>;
  if (item.target.kind === "section") {
    return (
      <a href={item.target.href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <OverlayLink
      kind="project"
      slug={item.target.slug}
      className={className}
      aria-label={COPY.work.openLabel(item.title)}
    >
      {children}
    </OverlayLink>
  );
}

/** The plain text links under a project: its case study, the live site, the source. */
export function EntryLinks({ item, className = "" }: { item: ShowcaseItem; className?: string }) {
  const link = "u-link t-label inline-flex items-center gap-1.5";
  return (
    <p className={`flex flex-wrap items-center gap-x-(--sp-6) gap-y-(--sp-3) ${className}`}>
      {item.target?.kind === "case-study" && (
        <OverlayLink kind="project" slug={item.target.slug} className={`${link} text-accent`}>
          {COPY.work.caseStudy}
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span className="sr-only">: {item.title}</span>
        </OverlayLink>
      )}
      {item.target?.kind === "section" && (
        <a href={item.target.href} className={`${link} text-accent`}>
          {COPY.work.inExperience}
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={2} data-dir="down" aria-hidden="true" />
        </a>
      )}
      {item.live && (
        <a
          href={item.live}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("project_live_click", { slug: item.key })}
          className={link}
        >
          {COPY.work.live}
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
          <span className="sr-only">: {item.title}</span>
        </a>
      )}
      {item.github && (
        <a
          href={item.github}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("project_source_click", { slug: item.key })}
          className={link}
        >
          {COPY.work.source}
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
          <span className="sr-only">: {item.title}</span>
        </a>
      )}
    </p>
  );
}
