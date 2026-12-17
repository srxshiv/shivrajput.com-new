"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import type { ShowcaseItem } from "@/lib/showcase";
import { COPY } from "@/lib/copy";
import { pad2 } from "@/lib/format";
import { EntryLinks, TitleLink } from "./EntryLinks";
import { Preview } from "./Preview";

type Tab = "advanced" | "hobby";

const EASE = [0.16, 1, 0.3, 1] as const;
/* quick out of the gate, gentle at the end: the opening feels immediate */
const SNAP = [0.22, 1, 0.36, 1] as const;
const FINE = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(FINE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
/** True for a mouse or trackpad; false on touch screens (and on the server). */
function useFinePointer() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(FINE).matches, () => false);
}

/**
 * Selected work: a full-width editorial list. Every project starts collapsed to its name, its line and its
 * stack. Pointing at a row (or focusing it, or tapping it on a touch screen)
 * opens that row alone; moving to another row hands the opening over.
 */
export function WorkShowcase({
  titleId,
  number,
  label,
  advanced,
  hobby,
}: {
  titleId: string;
  number: string;
  label: string;
  advanced: ShowcaseItem[];
  hobby: ShowcaseItem[];
}) {
  const fine = useFinePointer();
  const reduced = useReducedMotion() ?? false;
  /* the personal projects are shown first; MedikZo is one switch away */
  const [tab, setTab] = useState<Tab>(hobby.length ? "hobby" : "advanced");
  const items = tab === "advanced" || hobby.length === 0 ? advanced : hobby;
  const [open, setOpen] = useState<string | null>(null);

  /* ── which row is open ── */
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* opening is immediate; only closing waits a moment, so the pointer can
     cross the gap between two rows without the list collapsing */
  const openNow = (key: string) => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(key);
  };
  const openSoon = (key: string | null, wait: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(key), wait);
  };

  const onLeaveList = () => openSoon(null, 90);

  const switchTo = (next: Tab) => {
    if (next === tab) return;
    setOpen(null);
    setTab(next);
  };

  /* Hobby first, since it is what shows first */
  const tabs: { id: Tab; label: string; count: number }[] = [
    ...(hobby.length ? [{ id: "hobby" as Tab, label: COPY.work.tabs.hobby, count: hobby.length }] : []),
    { id: "advanced", label: COPY.work.tabs.advanced, count: advanced.length },
  ];

  return (
    <div className="relative">
      <div className="wrap relative pb-(--gap-l) pt-(--gap-s)">
        <h2 id={titleId} className="flex items-baseline gap-(--sp-4)">
          <span className="t-mono text-faint" aria-hidden="true">
            {number}
          </span>
          <span className="text-[clamp(2.75rem,7.2vw,7.75rem)] font-[720] uppercase leading-[0.88] tracking-[-0.035em] [font-variation-settings:'wdth'_82]">
            {label}
          </span>
        </h2>

        {/* which projects: a switch centred under the title, where the eye lands */}
        <div className="mt-(--sp-8) flex justify-center">
          <div role="group" aria-label={COPY.work.tabsLabel} className="work-switch">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => switchTo(t.id)}
                className="work-switch-option"
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="work-tab"
                    className="work-switch-thumb"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="work-switch-label">
                  {t.label}
                  <sup className="t-mono">{pad2(t.count)}</sup>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-(--sp-8)" onPointerLeave={onLeaveList}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.ol
              key={tab}
              className="work-list"
              data-has-open={open ? "" : undefined}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: reduced ? 0 : 0.4, ease: EASE }}
            >
              {items.map((item, i) => (
                <Row
                  key={item.key}
                  item={item}
                  index={i}
                  open={open === item.key}
                  fine={fine}
                  reduced={reduced}
                  onEnter={() => openNow(item.key)}
                  onLeave={() => openSoon(null, 100)}
                  onFocusIn={() => setOpen(item.key)}
                  onToggle={() => setOpen((o) => (o === item.key ? null : item.key))}
                />
              ))}
              <li aria-hidden="true" className="h-px bg-line" />
            </motion.ol>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Row({
  item,
  index,
  open,
  fine,
  reduced,
  onEnter,
  onLeave,
  onFocusIn,
  onToggle,
}: {
  item: ShowcaseItem;
  index: number;
  open: boolean;
  fine: boolean;
  reduced: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onFocusIn: () => void;
  onToggle: () => void;
}) {
  const moreId = `work-${item.key}-more`;
  const d = reduced ? 0 : 1;
  /* the first few technologies, as quiet inline text */
  const stack = item.stack.slice(0, 4).join(" · ");

  return (
    <motion.li
      id={`work-${item.key}`}
      className="work-row relative"
      data-open={open ? "" : undefined}
      /* the ink cursor unrolls into a band across the page over a row */
      data-cursor-band=""
      onPointerMove={(e) => fine && e.pointerType === "mouse" && !open && onEnter()}
      onPointerLeave={(e) => fine && e.pointerType === "mouse" && onLeave()}
      onFocus={(e) => {
        // keyboard focus opens the row; a tap or click handles itself
        if ((e.target as HTMLElement).matches(":focus-visible")) onFocusIn();
      }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 * d, delay: index * 0.05 * d, ease: EASE }}
    >
      <div className="h-px bg-line" aria-hidden="true" />

      {/* collapsed: name · line · stack, and nothing else */}
      <div
        className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-(--sp-5) gap-y-(--sp-3) py-[clamp(0.85rem,1.35vw,1.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.95fr)] lg:gap-x-[clamp(2rem,4vw,4.5rem)]"
        onClick={(e) => {
          if (fine) return;
          if ((e.target as HTMLElement).closest("a, button")) return;
          onToggle();
        }}
      >
        <h3 className="work-title font-serif text-[clamp(2.1rem,4vw,4.4rem)] font-normal leading-[1] tracking-[-0.025em]">
          <TitleLink item={item}>{item.title}</TitleLink>
        </h3>
        {/* touch screens: a tap on the row, or on this, opens it */}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={moreId}
          aria-label={`${open ? COPY.work.less : COPY.work.more}: ${item.title}`}
          className="row-start-1 col-start-2 flex h-10 w-10 cursor-pointer items-center justify-center self-center rounded-full bg-surface-2 lg:hidden"
        >
          <Plus
            className="h-4 w-4 transition-[rotate] duration-(--d-state)"
            style={{ rotate: open ? "45deg" : "0deg" }}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
        <p className="work-meta t-body-l col-span-full text-muted lg:col-span-1 lg:truncate">{item.summary}</p>
        {stack && (
          <p className="work-meta t-mono col-span-full text-faint lg:col-span-1 lg:text-right">
            <span className="sr-only">Stack: </span>
            {stack}
          </p>
        )}
      </div>

      {/* opened: a small picture on one side, a few lines on the other.
          Always in the page (folded shut), so the picture is already loaded
          when the row opens and everything arrives together. */}
      <motion.div
        id={moreId}
        className="overflow-hidden"
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{
          height: { duration: 0.3 * d, ease: SNAP },
          opacity: { duration: (open ? 0.22 : 0.14) * d, ease: "easeOut" },
        }}
        inert={!open}
        aria-hidden={!open}
      >
        <motion.div
          className="flex items-start gap-(--sp-6) pb-(--sp-6) pt-0 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.95fr)] lg:gap-x-[clamp(2rem,4vw,4.5rem)]"
          initial={false}
          animate={{ y: open ? 0 : 8 }}
          transition={{ duration: 0.3 * d, ease: SNAP }}
        >
          {(item.image || item.figures) && (
            <div
              className={`spot-frame relative aspect-[16/10] w-[38%] max-w-[220px] shrink-0 overflow-hidden rounded-[2px] lg:w-full ${item.image ? "" : "hidden lg:block"}`}
            >
              <Preview item={item} sizes="220px" eager />
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-(--sp-6) lg:col-span-2">
            <p className="t-body-l line-clamp-4 max-w-[46em] leading-[1.65] text-muted lg:line-clamp-3">{item.detail}</p>
            <EntryLinks item={item} />
          </div>
        </motion.div>
      </motion.div>
    </motion.li>
  );
}

