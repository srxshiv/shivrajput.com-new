/**
 * Opening and closing the case-study and article overlays.
 *
 * The open overlay lives in the URL (?project=slug or ?post=slug), written
 * with the History API so the statically rendered page never re-renders on
 * the server. Next keeps useSearchParams() in step with pushState, which is
 * how the overlay host finds out. Browser Back closes the overlay and leaves
 * the page exactly where it was.
 *
 * Browser-only: call these from event handlers.
 */

export type OverlayKind = "project" | "post";

/** true once this tab has pushed an overlay entry, so Back is safe to use */
let openedHere = false;
/** the element that opened the overlay, so focus can go back to it */
let trigger: HTMLElement | null = null;

export function overlayHref(kind: OverlayKind, slug: string): string {
  return `?${kind}=${encodeURIComponent(slug)}`;
}

export function openOverlay(
  kind: OverlayKind,
  slug: string,
  from?: HTMLElement | null
): void {
  trigger = from ?? (document.activeElement as HTMLElement | null);
  openedHere = true;
  window.history.pushState(null, "", overlayHref(kind, slug));
}

/** Move to another project or post inside the open overlay, without adding history. */
export function stepOverlay(kind: OverlayKind, slug: string): void {
  window.history.replaceState(window.history.state, "", overlayHref(kind, slug));
}

export function closeOverlay(): void {
  if (openedHere) {
    openedHere = false;
    window.history.back();
  } else {
    // arrived by a deep link: there is no entry of ours to go back to
    window.history.replaceState(null, "", window.location.pathname);
  }
}

/** Whether the overlay was opened in this tab (false after a cold deep link). */
export function wasOpenedHere(): boolean {
  return openedHere;
}

/** Called by the host when the URL no longer names an overlay (for example after Back). */
export function overlayClosed(): void {
  openedHere = false;
}

/**
 * The element to return focus to when the overlay closes, if it is still on
 * the page. Not cleared on read: the next open replaces it, and reading twice
 * must give the same answer (React runs effect cleanups twice in development).
 */
export function takeTrigger(): HTMLElement | null {
  return trigger && document.contains(trigger) ? trigger : null;
}
