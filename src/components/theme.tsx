"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { COPY } from "@/lib/copy";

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
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
      </svg>
    </button>
  );
}
