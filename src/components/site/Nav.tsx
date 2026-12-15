"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion, useScroll } from "framer-motion";
import type { SectionEntry, SectionId } from "@/lib/sections";
import { site } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { track } from "@/lib/track";
import { ResumeLink } from "@/components/ui/ResumeLink";
import { MobileMenu } from "./MobileMenu";

/** Which section is being read: the last one whose top has crossed 40% of the viewport. */
function useActiveSection(sections: SectionEntry[]): SectionId {
  const [active, setActive] = useState<SectionId>(sections[0]?.id ?? "top");
  const seen = useRef(new Set<string>());

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = sections[0]?.id ?? "top";
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= line) current = section.id;
      }
      // the very end of the page always belongs to the last section
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1]?.id ?? current;
      }
      setActive(current);
      if (!seen.current.has(current)) {
        seen.current.add(current);
        track("section_view", { section: current });
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  return active;
}

/* the ring around the monogram fills as the page is read */
function ProgressRing() {
  const { scrollYProgress } = useScroll();
  return (
    <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
      <circle cx="18" cy="18" r="16.5" fill="none" stroke="var(--line)" strokeWidth="1.5" />
      <motion.circle
        cx="18"
        cy="18"
        r="16.5"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        style={{ pathLength: scrollYProgress }}
      />
    </svg>
  );
}

/**
 * The navigation: one light capsule that stays with the reader. The places
 * to go are always visible, the section being read wears a soft highlight
 * that slides from link to link, and the ring around the monogram fills as
 * the page goes by. It sits on its own paper, so it reads the same over every
 * coloured section.
 */
export function Nav({ sections }: { sections: SectionEntry[] }) {
  const active = useActiveSection(sections);
  const links = sections.filter((section) => section.inNav);
  const current = sections.find((section) => section.id === active) ?? sections[0];
  const go = (to: SectionId) => track("nav_click", { to, from: active });
  const initials = site.name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  return (
    <nav
      aria-label={COPY.chrome.navLabel}
      className="tone-paper shadow-slip fixed left-1/2 top-3 z-50 flex h-[52px] w-[calc(100%-2*var(--margin))] max-w-fit -translate-x-1/2 items-center gap-1 rounded-full py-1.5 pl-1.5 pr-2 lg:top-4"
    >
      <a
        href="#top"
        onClick={() => go("top")}
        aria-label={`${site.name}: ${COPY.chrome.top}`}
        className="t-label relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      >
        <ProgressRing />
        <span aria-hidden="true">{initials}</span>
      </a>

      {/* desktop: every destination, with a highlight that slides to the one being read */}
      <ul className="hidden items-center lg:flex">
        {links.map((section) => {
          const isActive = section.id === active;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={() => go(section.id)}
                aria-current={isActive ? "location" : undefined}
                className={`t-label relative block rounded-full px-4 py-3 transition-colors duration-(--d-hover) hover:text-foreground ${isActive ? "text-foreground" : "text-muted"}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-here"
                    className="absolute inset-0 rounded-full bg-surface-2"
                    transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
                  />
                )}
                <span className="relative">{section.navLabel}</span>
              </a>
            </li>
          );
        })}
      </ul>

      {/* phone and tablet: the name and where you are */}
      <p className="t-label min-w-0 flex-1 truncate px-2 lg:hidden">
        <span className="t-mono mr-2 text-faint" aria-hidden="true">
          {current.number}
        </span>
        {current.id === "top" ? site.name : current.navLabel}
      </p>

      <ResumeLink
        from="nav"
        className="t-label ml-1 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-background transition-colors duration-(--d-hover) hover:bg-accent sm:px-4"
      >
        {COPY.chrome.resume}
        <ArrowUpRight className="u-nudge h-3.5 w-3.5" strokeWidth={2} data-dir="up-right" aria-hidden="true" />
      </ResumeLink>

      <MobileMenu sections={sections} active={active} onNavigate={go} />
    </nav>
  );
}
