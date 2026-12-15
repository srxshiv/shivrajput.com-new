import { COPY } from "@/lib/copy";

/** First stop for keyboard users: jumps past the navigation to the page content. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="t-label fixed left-(--margin) top-3 z-[90] -translate-y-[200%] rounded-xs bg-foreground px-4 py-3 text-background focus-visible:translate-y-0"
    >
      {COPY.chrome.skip}
    </a>
  );
}
