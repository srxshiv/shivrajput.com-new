"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import type { Post, Project } from "@/lib/types";
import { closeOverlay, overlayClosed, stepOverlay, wasOpenedHere } from "@/lib/overlay";
import { paintFor } from "@/lib/plates";
import { track } from "@/lib/track";
import { CaseStudy, CaseStudyBar } from "./CaseStudy";
import { Reader, ReaderBar } from "./Reader";
import { Sheet } from "./Sheet";

/**
 * Shows the case study or article named in the URL (?project=slug or
 * ?post=slug). Reading the URL here, inside its own Suspense boundary, is
 * what lets the page itself stay statically rendered.
 *
 * A link followed from elsewhere ("cold") jumps to the right part of the
 * page first and shows the overlay at once, with no transition.
 */
export function OverlayHost({ projects, posts }: { projects: Project[]; posts: Post[] }) {
  const params = useSearchParams();
  const projectSlug = params.get("project");
  const postSlug = params.get("post");

  const projectIndex = projectSlug ? projects.findIndex((p) => p.slug === projectSlug) : -1;
  const project = projectIndex >= 0 ? projects[projectIndex] : null;
  const post = !project && postSlug ? (posts.find((p) => p.slug === postSlug) ?? null) : null;
  const active = project ?? post;

  /* a deep link followed from elsewhere, as opposed to something clicked on this page */
  const cold = Boolean(active) && !wasOpenedHere();
  const isOpen = Boolean(active);

  useEffect(() => {
    if (!isOpen) overlayClosed();
  }, [isOpen]);

  const step = (to: Project) => {
    track("project_open", { slug: to.slug });
    stepOverlay("project", to.slug);
  };
  const previous = projectIndex > 0 ? projects[projectIndex - 1] : undefined;
  const next = projectIndex >= 0 && projectIndex < projects.length - 1 ? projects[projectIndex + 1] : undefined;

  return (
    <AnimatePresence>
      {cold && <ColdScroll key="cold" anchor={project ? `work-${project.slug}` : "writing"} />}
      {project && (
        <Sheet
          key="project"
          variant="side"
          cold={cold}
          labelledBy="overlay-title"
          onClose={closeOverlay}
          scrollKey={project.slug}
          bar={
            <CaseStudyBar
              project={project}
              position={projectIndex + 2}
              total={projects.length + 1}
              onPrevious={previous ? () => step(previous) : undefined}
              onNext={next ? () => step(next) : undefined}
            />
          }
        >
          <CaseStudy
            project={project}
            titleId="overlay-title"
            paint={paintFor(projectIndex)}
            next={next}
            onNext={next ? () => step(next) : undefined}
          />
        </Sheet>
      )}
      {post && (
        <Sheet
          key="post"
          variant="center"
          cold={cold}
          labelledBy="overlay-title"
          onClose={closeOverlay}
          scrollKey={post.slug}
          bar={<ReaderBar post={post} />}
        >
          <Reader post={post} titleId="overlay-title" />
        </Sheet>
      )}
    </AnimatePresence>
  );
}

/** On a deep link, put the page where the overlay's subject lives, instantly. */
function ColdScroll({ anchor }: { anchor: string }) {
  useEffect(() => {
    document.getElementById(anchor)?.scrollIntoView({ behavior: "instant", block: "start" });
    // once, when the deep link lands
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
