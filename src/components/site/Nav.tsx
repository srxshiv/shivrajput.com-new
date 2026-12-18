"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { ArrowDown } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import type { SectionEntry, SectionId } from "@/lib/sections";
import { site } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { track } from "@/lib/track";
import { ResumeLink } from "@/components/ui/ResumeLink";
import { ThemeMenu } from "@/components/theme";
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

/* true once the page has left its first few pixels */
function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > threshold);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [threshold]);
  return scrolled;
}

/**
 * The navigation: the monogram on the left, the theme menu and the résumé on
 * the right (the theme menu on desktop only; phones find it in the menu), and in
 * the middle a floating capsule with the five places that matter (Home,
 * About, Projects, Experience, Contact). A "+" hinge at its end folds out the
 * rest (Skills, Sticky notes) and folds them away again.
 *
 * The section being read is marked by a drop of ink that slides from link to
 * link: its leading edge is sprung tighter than its trailing one, so it
 * stretches as it travels and gathers when it lands, and the letters it
 * passes over turn inside out. Hovering a link rolls its letters over and
 * lays a faint wash under it. The capsule's own outline is drawn round as
 * the page is read. On phones the capsule shrinks to the section being read
 * and opens the full-screen menu.
 */
export function Nav({ sections }: { sections: SectionEntry[] }) {
  const active = useActiveSection(sections);
  const scrolled = useScrolled();
  const go = (to: SectionId) => track("nav_click", { to, from: active });
  const initials = site.name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2);
  const current = sections.find((section) => section.id === active);

  return (
    <nav aria-label={COPY.chrome.navLabel} className="site-nav" data-scrolled={scrolled || undefined}>
      <div className="site-nav-glass" aria-hidden="true" />

      {/* equal sides below desktop, so the pocket sits dead centre; on desktop the sides
          keep their content's width, so an open capsule never runs into the résumé */}
      <div className="wrap relative grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-(--sp-2) lg:h-20 lg:grid-cols-[1fr_auto_1fr] lg:gap-(--sp-3)">
        <a
          href="#top"
          onClick={() => go("top")}
          aria-label={`${site.name}: ${COPY.chrome.top}`}
          className="nav-mark justify-self-start"
        >
          <span aria-hidden="true">{initials}</span>
        </a>

        <div className="justify-self-center">
          <Capsule sections={sections} active={active} onNavigate={go} />

          {/* phones and tablets: where you are, and the way to everything else */}
          <MobileMenu sections={sections} active={active} onNavigate={go} className="nav-pocket t-label">
            <span className="nav-pocket-dot" aria-hidden="true" />
            <span className="nav-pocket-label">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={current?.id}
                  className="inline-block"
                  initial={{ y: "110%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "-110%", opacity: 0 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                >
                  {current?.navLabel}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="nav-pocket-menu" aria-hidden="true">
              <span />
              <span />
            </span>
          </MobileMenu>
        </div>

        <div className="flex items-center gap-(--sp-2) justify-self-end">
          <ThemeMenu className="hidden lg:block" />
          <ResumeLink download from="nav" aria-label={COPY.chrome.resume} className="nav-resume t-label">
            <span className="nav-resume-full">{COPY.chrome.resume}</span>
            <span className="nav-resume-short">{COPY.chrome.resumeShort}</span>
            <ArrowDown className="u-nudge h-3.5 w-3.5" strokeWidth={2} data-dir="down" aria-hidden="true" />
          </ResumeLink>
        </div>
      </div>
    </nav>
  );
}

/* ── the capsule (desktop) ──────────────────────────────────────── */

type Box = { l: number; w: number };
const MORE = "more";
type Slot = SectionId | typeof MORE;

const LEAD = { type: "spring", stiffness: 430, damping: 36 } as const;
const TRAIL = { type: "spring", stiffness: 160, damping: 22 } as const;

function Capsule({
  sections,
  active,
  onNavigate,
}: {
  sections: SectionEntry[];
  active: SectionId;
  onNavigate: (to: SectionId) => void;
}) {
  const reduced = useReducedMotion();
  const main = sections.filter((section) => section.inNav);
  const extra = sections.filter((section) => !section.inNav);
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState<Slot | null>(null);

  const shell = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const boxes = useRef(new Map<Slot, Box>());

  /* where the ink is: its two edges, in px from the row's left */
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const inkWidth = useTransform([left, right], ([l, r]: number[]) => Math.max(0, r - l));

  /* the wash under the hovered link */
  const [wash, setWash] = useState<Box>({ l: 0, w: 0 });

  /* the ink rests on the active link, or on the hinge while the active one is folded away */
  const inExtra = extra.some((section) => section.id === active);
  const target: Slot = inExtra && !open ? MORE : active;

  const targetRef = useRef<Slot>(target);
  /* where the ink was last sent, so a re-measure only moves it if its link moved */
  const sent = useRef<Box | null>(null);

  /* every link's place in the row (offsets ignore transforms, so the rolling letters never disturb them) */
  const measure = useCallback(() => {
    row.current?.querySelectorAll<HTMLElement>("[data-slot]").forEach((el) => {
      boxes.current.set(el.dataset.slot as Slot, { l: el.offsetLeft, w: el.offsetWidth });
    });
  }, []);

  const moveInk = useCallback(
    (instant: boolean) => {
      const box = boxes.current.get(targetRef.current);
      if (!box) return;
      const l = box.l;
      const r = box.l + box.w;
      const first = !sent.current;
      sent.current = box;
      if (instant || reduced || first) {
        left.jump(l);
        right.jump(r);
        return;
      }
      // the edge in front leads, the one behind is dragged along
      const forward = l > left.get();
      const a = animate(left, l, forward ? TRAIL : LEAD);
      const b = animate(right, r, forward ? LEAD : TRAIL);
      return () => {
        a.stop();
        b.stop();
      };
    },
    [reduced, left, right]
  );

  // measured before paint, and again whenever the row changes size (fonts arriving, a
  // resize, the fold opening); the ink is only re-placed if its own link moved
  useLayoutEffect(() => {
    measure();
    moveInk(true);
    shell.current?.setAttribute("data-ready", "");
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      measure();
      const box = boxes.current.get(targetRef.current);
      if (box && (box.l !== sent.current?.l || box.w !== sent.current?.w)) moveInk(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, moveInk]);

  useEffect(() => {
    targetRef.current = target;
    return moveInk(false);
  }, [target, moveInk]);

  /* the outline, drawn round as the page is read */
  const { scrollYProgress } = useScroll();
  const shellW = useMotionValue(0);
  const shellH = useMotionValue(0);
  const [radius, setRadius] = useState(0);
  useLayoutEffect(() => {
    const el = shell.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      shellW.set(el.offsetWidth);
      shellH.set(el.offsetHeight);
      setRadius(el.offsetHeight / 2);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [shellW, shellH]);
  const perimeter = useTransform([shellW, shellH], ([w, h]: number[]) => 2 * (w - h) + Math.PI * h);
  const dashes = useTransform(perimeter, (p) => `${p} ${p}`);
  const traced = useTransform([perimeter, scrollYProgress], ([p, read]: number[]) => p * (1 - read));

  const heat = (slot: Slot | null) => {
    setHot(slot);
    const box = slot ? boxes.current.get(slot) : null;
    if (box) setWash(box);
  };

  const link = (section: SectionEntry) => (
    <a
      key={section.id}
      data-slot={section.id}
      href={`#${section.id}`}
      onClick={() => onNavigate(section.id)}
      onPointerEnter={() => heat(section.id)}
      onPointerLeave={() => heat(null)}
      onFocus={() => heat(section.id)}
      onBlur={() => heat(null)}
      aria-current={section.id === active ? "location" : undefined}
      className="nav-link t-label"
      data-hot={hot === section.id || undefined}
    >
      <Roll text={section.navLabel} />
      <Inverse slot={section.id} boxes={boxes} left={left} right={right}>
        <Roll text={section.navLabel} />
      </Inverse>
      <span className="sr-only">{section.navLabel}</span>
    </a>
  );

  return (
    <div ref={shell} className="nav-capsule">
      <svg className="nav-trace" aria-hidden="true">
        <rect x="0" y="0" width="100%" height="100%" rx={radius} ry={radius} className="nav-trace-base" />
        {radius > 0 && (
          <motion.rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx={radius}
            ry={radius}
            className="nav-trace-read"
            style={{ strokeDasharray: dashes, strokeDashoffset: traced }}
          />
        )}
      </svg>

      <div ref={row} className="nav-row">
        <motion.span
          className="nav-wash"
          aria-hidden="true"
          initial={false}
          animate={{ x: wash.l, width: wash.w, opacity: hot && hot !== target ? 1 : 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32, opacity: { duration: 0.2 } }}
        />
        <motion.span className="nav-ink" aria-hidden="true" style={{ x: left, width: inkWidth }} />

        {main.map((section) => link(section))}

        {extra.length > 0 && (
          <>
            <button
              data-slot={MORE}
              type="button"
              onClick={() => setOpen((o) => !o)}
              onPointerEnter={() => heat(MORE)}
              onPointerLeave={() => heat(null)}
              onFocus={() => heat(MORE)}
              onBlur={() => heat(null)}
              aria-expanded={open}
              aria-controls="nav-more"
              aria-label={COPY.chrome.nav.moreLabel}
              title={COPY.chrome.nav.moreLabel}
              className="nav-hinge"
              data-open={open || undefined}
              data-hot={hot === MORE || undefined}
            >
              <Plus />
              <Inverse slot={MORE} boxes={boxes} left={left} right={right}>
                <Plus />
              </Inverse>
            </button>

            <motion.div
              id="nav-more"
              className="nav-fold"
              initial={false}
              animate={{ width: open ? "auto" : 0, opacity: open ? 1 : 0 }}
              transition={{
                width: reduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 34 },
                opacity: { duration: open ? 0.4 : 0.18 },
              }}
              inert={!open}
            >
              <div className="nav-fold-row" data-open={open || undefined}>
                {extra.map((section, i) => (
                  <span key={section.id} className="nav-fold-item" style={{ "--item": i } as CSSProperties}>
                    {link(section)}
                  </span>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * A copy of a link's content in inverted colours, laid exactly over it and
 * cut to wherever the ink is, so letters the ink passes over turn inside out.
 */
function Inverse({
  slot,
  boxes,
  left,
  right,
  children,
}: {
  slot: Slot;
  boxes: MutableRefObject<Map<Slot, Box>>;
  left: MotionValue<number>;
  right: MotionValue<number>;
  children: React.ReactNode;
}) {
  const clipPath = useTransform([left, right], ([l, r]: number[]) => {
    const box = boxes.current.get(slot);
    if (!box) return "inset(0 100% 0 0)";
    const from = Math.max(0, l - box.l);
    const to = Math.max(0, box.l + box.w - r);
    return from + to >= box.w ? "inset(0 100% 0 0)" : `inset(0 ${to}px 0 ${from}px)`;
  });
  return (
    <motion.span className="nav-inverse" style={{ clipPath }} aria-hidden="true">
      {children}
    </motion.span>
  );
}

/* a label whose letters roll over, one after another, when its link is hot */
function Roll({ text }: { text: string }) {
  return (
    <span className="roll" aria-hidden="true">
      {Array.from(text).map((ch, i) => (
        <span key={i} className="roll-ch" data-ch={ch === " " ? " " : ch} style={{ "--i": i } as CSSProperties}>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
}

function Plus() {
  return (
    <span className="nav-plus" aria-hidden="true">
      <span />
      <span />
    </span>
  );
}
