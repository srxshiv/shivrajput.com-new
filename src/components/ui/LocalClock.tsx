"use client";

import { useSyncExternalStore } from "react";

const TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function subscribe(tick: () => void) {
  const id = setInterval(tick, 5000);
  return () => clearInterval(id);
}

const now = () => TIME.format(new Date());
const placeholder = () => "--:--";

/**
 * Shiv's local time (IST) as "HH:MM", or null on the server and during
 * hydration. The page is cached, so the server must never print a real time.
 */
export function useIstTime(): string | null {
  const value = useSyncExternalStore(subscribe, now, placeholder);
  return value === "--:--" ? null : value;
}

/** The hour in IST (0–23), or null before the browser has taken over. */
export function useIstHour(): number | null {
  const time = useIstTime();
  return time ? Number(time.slice(0, 2)) : null;
}

/**
 * The time in Dehradun. Renders "--:--" in the server HTML and reserves its
 * width, so the real time arrives without a hydration error or a shift.
 */
export function LocalClock({ className, suffix = "IST" }: { className?: string; suffix?: string | null }) {
  const time = useSyncExternalStore(subscribe, now, placeholder);
  return (
    <span className={className}>
      <time className="nums inline-block min-w-[5ch]">{time}</time>
      {suffix ? <span className="ml-1">{suffix}</span> : null}
    </span>
  );
}
