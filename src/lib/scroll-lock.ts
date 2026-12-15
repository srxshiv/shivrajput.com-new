/**
 * Stops the page scrolling while a modal layer is open. Reference-counted, so
 * the mobile menu, the palette and an overlay can overlap without one of them
 * unlocking the page under another. The root keeps `scrollbar-gutter: stable`
 * (globals.css), so nothing shifts sideways when the scrollbar goes.
 */
let locks = 0;

export function lockScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  locks += 1;
  if (locks === 1) document.documentElement.setAttribute("data-locked", "");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.documentElement.removeAttribute("data-locked");
  };
}

/**
 * Makes the page behind a modal unreachable for keyboard and assistive tech.
 * Everything outside the modal lives in #site (see Home.tsx).
 */
let inertCount = 0;

export function inertSite(): () => void {
  if (typeof document === "undefined") return () => {};
  const site = document.getElementById("site");
  inertCount += 1;
  if (inertCount === 1) site?.setAttribute("inert", "");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    inertCount = Math.max(0, inertCount - 1);
    if (inertCount === 0) site?.removeAttribute("inert");
  };
}
