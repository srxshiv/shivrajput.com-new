"use client";

import { useEffect, useState } from "react";
import { COPY } from "@/lib/copy";

/**
 * "3 here now": how many people are on the site at this moment. Asked once on
 * load and then every minute; shows nothing at all unless the answer is at
 * least one.
 */
export function LiveCount({ className = "" }: { className?: string }) {
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch("/api/live")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { active?: number | null } | null) => {
          if (!cancelled) setActive(typeof data?.active === "number" ? data.active : null);
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (active === null || active < 1) return null;
  return (
    <span className={`t-mono inline-flex items-center gap-2 text-muted ${className}`} title={COPY.chrome.footer.liveTitle}>
      <span className="h-1.5 w-1.5 rounded-full bg-pencil" aria-hidden="true" />
      {COPY.chrome.footer.live(active)}
    </span>
  );
}
