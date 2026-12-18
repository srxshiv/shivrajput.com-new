"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Droplet, Moon, Sun, Waves } from "lucide-react";
import { COPY } from "@/lib/copy";
import { setCursorFx, useCursorFx } from "@/lib/cursor-fx";

/**
 * The studio-grey ground is the default for everyone (it is where the
 * cursor's fluid lives); the light "warm paper" theme is a choice the
 * visitor makes with the toggle. The storage key changed when grey became
 * the default, so a "light" saved by the earlier light-first site does not
 * carry over.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="theme-v2">
      {children}
    </NextThemesProvider>
  );
}

/** Flip between light and dark. For callers such as the command palette. */
export function useToggleTheme() {
  const { setTheme } = useTheme();
  // read the class the inline theme script maintains, not React state, so the
  // first click is right even before next-themes has re-rendered
  return () =>
    setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
}

/**
 * A square button with a half-filled disc. The icon is the same in both
 * themes (it simply reads inverted), so nothing depends on knowing the theme
 * during render and there is no hydration mismatch to guard against.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const toggle = useToggleTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={COPY.chrome.theme.toggle}
      title={COPY.chrome.theme.toggle}
      className={`icon-button ${className}`}
    >
      <HalfDisc />
    </button>
  );
}

function HalfDisc() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
    </svg>
  );
}

/**
 * A pill in the navigation, beside the résumé: the half-disc and the mark the
 * cursor leaves (a drop of ink, or waves). It opens a small card below it with
 * two choices: the theme (dark or light) and what the cursor leaves on the
 * background (ink or colourless water). Closes on Esc or a click outside.
 * Desktop only: the cursor effects need a mouse.
 */
export function ThemeMenu({ className = "" }: { className?: string }) {
  const T = COPY.chrome.theme;
  const [open, setOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const fx = useCursorFx();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        aria-label={T.menu}
        title={T.menu}
        className="nav-theme"
      >
        <HalfDisc />
        <span className="nav-theme-rule" aria-hidden="true" />
        {fx === "waves" ? (
          <Waves className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Droplet className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="group"
            aria-label={T.menu}
            className="theme-menu"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
          >
            <Choice
              label={T.ground}
              value={resolvedTheme}
              onPick={setTheme}
              options={[
                { value: "dark", label: T.dark, icon: <Moon className="h-3.5 w-3.5" strokeWidth={2} /> },
                { value: "light", label: T.light, icon: <Sun className="h-3.5 w-3.5" strokeWidth={2} /> },
              ]}
            />
            <Choice
              label={T.cursor}
              value={fx ?? "ink"}
              onPick={(value) => setCursorFx(value === "waves" ? "waves" : "ink")}
              options={[
                { value: "ink", label: T.ink, icon: <Droplet className="h-3.5 w-3.5" strokeWidth={2} /> },
                { value: "waves", label: T.waves, icon: <Waves className="h-3.5 w-3.5" strokeWidth={2} /> },
              ]}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* one row of the menu: a label over two pressable halves, the chosen one inked */
function Choice({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string | undefined;
  options: { value: string; label: string; icon: ReactNode }[];
  onPick: (value: string) => void;
}) {
  const group = useId();
  return (
    <div className="theme-choice" role="group" aria-labelledby={group}>
      <p id={group} className="t-mono uppercase tracking-[0.08em] text-faint">
        {label}
      </p>
      <div className="theme-seg">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button key={option.value} type="button" aria-pressed={on} onClick={() => onPick(option.value)}>
              {on && (
                <motion.span
                  layoutId={`${group}-thumb`}
                  className="theme-thumb"
                  transition={{ type: "spring", stiffness: 520, damping: 36 }}
                />
              )}
              <span aria-hidden="true">{option.icon}</span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
