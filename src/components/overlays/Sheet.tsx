"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion, useScroll } from "framer-motion";
import { COPY } from "@/lib/copy";
import { takeTrigger } from "@/lib/overlay";
import { inertSite, lockScroll } from "@/lib/scroll-lock";
import { useFocusTrap } from "@/lib/use-focus-trap";

const DESKTOP = "(min-width: 64rem)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(DESKTOP);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const SHEET_EASE = [0.65, 0, 0.35, 1] as const;

/**
 * The surface a case study or an article opens on. A modal dialog: focus
 * moves in and is kept in, Esc / the scrim / Close / browser Back all close
 * it, the page behind is locked and inert, and focus returns to whatever
 * opened it.
 *
 *   variant "side"    slides in from the right; the page stays visible on the left
 *   variant "center"  rises a little, centred, for reading
 *   On phones both come up from the bottom, full screen.
 *   cold              opened by a deep link: appear with no transition
 */
export function Sheet({
  variant,
  cold,
  labelledBy,
  onClose,
  bar,
  children,
  scrollKey,
}: {
  variant: "side" | "center";
  cold: boolean;
  labelledBy: string;
  onClose: () => void;
  /** the sticky bar's contents, left of the Close button */
  bar: ReactNode;
  children: ReactNode;
  /** changes when the content is swapped (Previous / Next), to return to the top */
  scrollKey: string;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const desktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => true
  );
  const { scrollYProgress } = useScroll({ container: scroller });

  useFocusTrap(sheet, true, { onEscape: onClose, initial: "[data-close]", restore: false });

  useEffect(() => {
    const unlock = lockScroll();
    const release = inertSite();
    return () => {
      unlock();
      release();
      takeTrigger()?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [scrollKey]);

  const hidden = reduced
    ? { opacity: 0 }
    : !desktop
      ? { y: "100%" }
      : variant === "side"
        ? { x: "100%" }
        : { y: "4%", opacity: 0 };
  const shown = { x: 0, y: 0, opacity: 1 };
  const duration = reduced ? 0.15 : variant === "side" || !desktop ? 0.52 : 0.45;

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <motion.div
        className="absolute inset-0 bg-scrim"
        onClick={onClose}
        aria-hidden="true"
        initial={cold ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      />
      <motion.div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`shadow-sheet absolute inset-y-0 z-[71] flex w-full flex-col overflow-hidden bg-surface ${
          variant === "side"
            ? "right-0 lg:w-[min(980px,92vw)] lg:rounded-l-[28px]"
            : "left-1/2 -translate-x-1/2 lg:inset-y-(--sp-5) lg:w-[min(780px,92vw)] lg:rounded-[28px]"
        }`}
        initial={cold ? false : hidden}
        animate={shown}
        exit={{ ...hidden, transition: { duration: reduced ? 0.15 : 0.38, ease: SHEET_EASE } }}
        transition={{ duration, ease: SHEET_EASE }}
      >
        <div className="relative flex h-16 shrink-0 items-center gap-(--sp-4) px-(--sp-5) sm:px-(--sp-7)">
          <div className="flex min-w-0 flex-1 items-center gap-(--sp-4)">{bar}</div>
          <button
            type="button"
            data-close=""
            onClick={onClose}
            className="t-label inline-flex shrink-0 cursor-pointer items-center gap-2 py-2"
          >
            {COPY.overlays.close}
            <span className="kbd hidden lg:inline-flex" aria-hidden="true">
              {COPY.overlays.esc}
            </span>
          </button>
          {/* how far through the sheet the reader is */}
          <motion.span
            className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent"
            style={{ scaleX: scrollYProgress }}
            aria-hidden="true"
          />
        </div>
        <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <motion.div
            key={scrollKey}
            initial={cold || reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: cold ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
