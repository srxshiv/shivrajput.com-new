"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import { openOverlay, overlayHref, type OverlayKind } from "@/lib/overlay";
import { track } from "@/lib/track";

/**
 * Opens a case study or an article in the overlay. It is a real link to
 * ?project=slug / ?post=slug, so a new-tab or middle click still lands on a
 * working deep link; a plain click opens the overlay in place, without
 * losing the visitor's position on the page.
 */
export function OverlayLink({
  kind,
  slug,
  children,
  ...rest
}: {
  kind: OverlayKind;
  slug: string;
} & Omit<ComponentPropsWithoutRef<"a">, "href" | "onClick">) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    track(kind === "project" ? "project_open" : "post_open", { slug });
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return; // let the browser open the deep link
    }
    event.preventDefault();
    openOverlay(kind, slug, event.currentTarget);
  };
  return (
    <a href={overlayHref(kind, slug)} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}
