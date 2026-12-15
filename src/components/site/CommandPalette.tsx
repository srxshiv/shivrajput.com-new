"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { SectionEntry } from "@/lib/sections";
import { site, socials } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { openOverlay, overlayHref } from "@/lib/overlay";
import { lockScroll } from "@/lib/scroll-lock";
import { track } from "@/lib/track";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useToggleTheme } from "@/components/theme";
import { OPEN_PALETTE } from "./PaletteButton";

export type PaletteProject = { slug: string; title: string; year: string };
export type PalettePost = { slug: string; title: string };

type Item = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  /** a real destination: rendered as a link, so it also works without this script */
  href?: string;
  external?: boolean;
  run?: () => void;
};

const T = COPY.chrome.palette;

/**
 * ⌘K: jump to a section, open a project or a post, grab a link. A quick way
 * around the page for people who like the keyboard; everything in it is also
 * reachable by scrolling.
 */
export function CommandPalette({
  sections,
  projects,
  posts,
}: {
  sections: SectionEntry[];
  projects: PaletteProject[];
  posts: PalettePost[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const toggleTheme = useToggleTheme();

  const close = () => setOpen(false);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setIndex(0);
        setOpen((current) => !current);
      }
    };
    const onOpen = () => {
      setQuery("");
      setIndex(0);
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE, onOpen);
    };
  }, []);

  useFocusTrap(panel, open, { onEscape: close, initial: "input" });
  useEffect(() => (open ? lockScroll() : undefined), [open]);

  const items = useMemo<Item[]>(
    () => [
      ...sections.map((section) => ({
        id: `section-${section.id}`,
        group: T.groups.sections,
        label: section.label,
        hint: section.number,
        href: `#${section.id}`,
        run: () => track("nav_click", { to: section.id, from: "palette" }),
      })),
      ...projects.map((project) => ({
        id: `project-${project.slug}`,
        group: T.groups.projects,
        label: project.title,
        hint: project.year,
        href: overlayHref("project", project.slug),
        run: () => {
          track("project_open", { slug: project.slug });
          openOverlay("project", project.slug, null);
        },
      })),
      ...posts.map((post) => ({
        id: `post-${post.slug}`,
        group: T.groups.writing,
        label: post.title,
        href: overlayHref("post", post.slug),
        run: () => {
          track("post_open", { slug: post.slug });
          openOverlay("post", post.slug, null);
        },
      })),
      {
        id: "resume",
        group: T.groups.links,
        label: T.resume,
        href: site.resume,
        external: true,
        run: () => track("resume_click", { from: "palette" }),
      },
      {
        id: "copy-email",
        group: T.groups.links,
        label: T.copyEmail,
        hint: site.email,
        run: () => {
          track("copy_email", { from: "palette" });
          void navigator.clipboard?.writeText(site.email).catch(() => {});
        },
      },
      ...socials.map((social) => ({
        id: `social-${social.label}`,
        group: T.groups.links,
        label: social.label,
        href: social.href,
        external: true,
      })),
      { id: "theme", group: T.groups.theme, label: T.toggleTheme, run: toggleTheme },
    ],
    [sections, projects, posts, toggleTheme]
  );

  const needle = query.trim().toLowerCase();
  const matches = needle
    ? items.filter((item) => `${item.label} ${item.group} ${item.hint ?? ""}`.toLowerCase().includes(needle))
    : items;
  const activeIndex = Math.min(index, Math.max(0, matches.length - 1));
  const activeId = matches[activeIndex] ? `palette-${matches[activeIndex].id}` : undefined;

  const move = (to: number) => {
    const next = (to + matches.length) % Math.max(1, matches.length);
    setIndex(next);
    const el = matches[next] && document.getElementById(`palette-${matches[next].id}`);
    el?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(activeIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeId) document.getElementById(activeId)?.click();
    }
  };

  /* overlay links are opened in place; section anchors and external links are left to the browser */
  const activate = (item: Item, event: React.MouseEvent) => {
    const overlay = item.id.startsWith("project-") || item.id.startsWith("post-");
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (overlay && !plain) return;
    if (overlay || !item.href) event.preventDefault();
    close();
    // let the palette release focus and the scroll lock before anything opens over the page
    if (overlay) setTimeout(() => item.run?.(), 0);
    else item.run?.();
  };

  let lastGroup = "";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center px-(--margin) pt-[18vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-scrim" onClick={close} aria-hidden="true" />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={T.title}
            className="shadow-lift relative flex max-h-[62vh] w-full max-w-[580px] flex-col overflow-hidden rounded-[28px] bg-surface"
          >
            <div className="flex items-center gap-(--sp-3) px-(--sp-6)">
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setIndex(0);
                }}
                onKeyDown={onKeyDown}
                placeholder={T.placeholder}
                aria-label={T.placeholder}
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={activeId}
                autoComplete="off"
                spellCheck={false}
                className="t-statement h-[4.5rem] min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint"
              />
              <span className="kbd">{T.hint}</span>
            </div>

            <div ref={list} id="palette-list" role="listbox" aria-label={T.title} className="overflow-y-auto overscroll-contain px-(--sp-3) pb-(--sp-3)">
              {matches.length === 0 && <p className="t-voice px-(--sp-3) py-(--sp-5) text-muted">{T.empty}</p>}
              {matches.map((item, i) => {
                const heading = item.group !== lastGroup ? item.group : null;
                lastGroup = item.group;
                const active = i === activeIndex;
                const className = `flex w-full cursor-pointer items-baseline gap-(--sp-3) rounded-full px-(--sp-4) py-2.5 text-left ${
                  active ? "bg-surface-2 text-foreground" : "text-muted"
                }`;
                const inner = (
                  <>
                    <span className="t-body min-w-0 flex-1 truncate">{item.label}</span>
                    {item.hint && <span className="t-mono shrink-0 text-faint">{item.hint}</span>}
                  </>
                );
                return (
                  <div key={item.id}>
                    {heading && <p className="t-label px-(--sp-4) pb-1 pt-(--sp-4) text-faint">{heading}</p>}
                    {item.href ? (
                      <a
                        id={`palette-${item.id}`}
                        role="option"
                        aria-selected={active}
                        tabIndex={-1}
                        href={item.href}
                        {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        onClick={(event) => activate(item, event)}
                        onPointerMove={() => setIndex(i)}
                        className={className}
                      >
                        {inner}
                      </a>
                    ) : (
                      <button
                        id={`palette-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        tabIndex={-1}
                        onClick={(event) => activate(item, event)}
                        onPointerMove={() => setIndex(i)}
                        className={className}
                      >
                        {inner}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
