"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    /** set once the reveal observer is running (see the guard script in layout.tsx) */
    __reveal?: boolean;
  }
}

/**
 * One IntersectionObserver for every `[data-reveal]` on the page. When an
 * element comes 15% into the viewport it gets `data-in`, and CSS plays its
 * entrance once. Elements added later (an overlay opening, a new guestbook
 * note) are picked up by a MutationObserver.
 *
 * Mounted once, in the root layout. Renders nothing.
 */
export function RevealProvider() {
  useEffect(() => {
    const show = (el: Element) => el.setAttribute("data-in", "");

    if (typeof IntersectionObserver === "undefined") {
      document.querySelectorAll("[data-reveal]").forEach(show);
      window.__reveal = true;
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0 }
    );

    const watch = (root: ParentNode) => {
      if (root instanceof Element && root.matches("[data-reveal]:not([data-in])")) io.observe(root);
      root.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    };
    watch(document);

    const mo = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) watch(node);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    window.__reveal = true;
    // the guard script may already have given up on us: mark the document again
    document.documentElement.setAttribute("data-js", "");

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
