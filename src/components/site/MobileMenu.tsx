"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { SectionEntry, SectionId } from "@/lib/sections";
import { site, socials } from "@/lib/data";
import { COPY } from "@/lib/copy";
import { lockScroll } from "@/lib/scroll-lock";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { CopyButton } from "@/components/ui/CopyButton";
import { ThemeToggle } from "@/components/theme";

/**
 * The menu for phones and tablets: a sheet that drops from the top with the
 * five links set large, the email, the socials and the theme switch. Focus is
 * kept inside while it is open, Esc closes it, and the page behind is locked.
 */
export function MobileMenu({
  sections,
  active,
  onNavigate,
  className,
  children,
}: {
  sections: SectionEntry[];
  active: SectionId;
  onNavigate: (to: SectionId) => void;
  /** the trigger's look and content; a plain "Menu" by default */
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const close = () => setOpen(false);

  useFocusTrap(sheet, open, { onEscape: close });
  useEffect(() => (open ? lockScroll() : undefined), [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={children ? COPY.chrome.menuLabel : undefined}
        className={className ?? "t-label flex h-10 shrink-0 cursor-pointer items-center rounded-full px-3 lg:hidden"}
      >
        {children ?? COPY.chrome.menu}
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="menu"
                ref={sheet}
                role="dialog"
                aria-modal="true"
                aria-label={COPY.chrome.menuLabel}
                className="tone-paper fixed inset-x-0 top-0 z-[60] flex max-h-svh flex-col overflow-y-auto rounded-b-[28px] bg-background px-(--margin) pb-(--sp-7) pt-3 shadow-lift lg:hidden"
                initial={reduced ? { opacity: 0 } : { y: "-100%" }}
                animate={reduced ? { opacity: 1 } : { y: 0 }}
                exit={reduced ? { opacity: 0 } : { y: "-100%" }}
                transition={{ duration: reduced ? 0.15 : 0.32, ease: [0.65, 0, 0.35, 1] }}
              >
                <div className="flex h-12 items-center justify-between">
                  <span className="t-label">{site.name}</span>
                  <button type="button" onClick={close} className="t-label -mr-1 cursor-pointer px-1 py-2">
                    {COPY.chrome.close}
                  </button>
                </div>

                <ul className="mt-(--sp-5)">
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        onClick={() => {
                          onNavigate(section.id);
                          close();
                        }}
                        aria-current={section.id === active ? "location" : undefined}
                        className={`flex items-baseline gap-(--sp-4) py-(--sp-2) ${section.id === active ? "text-accent" : ""}`}
                      >
                        <span className="t-mono text-faint" aria-hidden="true">
                          {section.number}
                        </span>
                        <span className="t-display-l text-[clamp(2rem,9vw,3.25rem)]">{section.navLabel}</span>
                      </a>
                    </li>
                  ))}
                </ul>

                <div className="mt-(--sp-6) flex flex-wrap items-baseline gap-x-(--sp-4) gap-y-2">
                  <a href={`mailto:${site.email}`} className="t-body-l u-link" data-always="">
                    {site.email}
                  </a>
                  <CopyButton
                    value={site.email}
                    from="menu"
                    label={COPY.chrome.copyEmail}
                    copiedLabel={COPY.chrome.copied}
                    ariaLabel={COPY.hero.copyLabel}
                  />
                </div>

                <div className="mt-(--sp-6) flex items-center justify-between gap-(--sp-4)">
                  <ul className="flex flex-wrap gap-x-(--sp-5) gap-y-2">
                    {socials.map((social) => (
                      <li key={social.label}>
                        <a href={social.href} target="_blank" rel="noopener noreferrer" className="t-label text-muted">
                          {social.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <ThemeToggle />
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
