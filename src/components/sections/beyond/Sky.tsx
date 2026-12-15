"use client";

import { COPY } from "@/lib/copy";
import { LocalClock, useIstHour } from "@/components/ui/LocalClock";

/* four flat skies; the stone is neutral until the browser knows the time */
function skyOf(hour: number | null): { color: string; label: string } {
  const sky = COPY.beyond.sky;
  if (hour === null) return { color: "var(--surface-2)", label: "" };
  if (hour >= 5 && hour < 8) return { color: "#F2B079", label: sky.dawn };
  if (hour >= 8 && hour < 12) return { color: "#A9CFE8", label: sky.morning };
  if (hour >= 12 && hour < 17) return { color: "#A9CFE8", label: sky.afternoon };
  if (hour >= 17 && hour < 20) return { color: "#F4623A", label: sky.dusk };
  if (hour >= 20) return { color: "#2A2940", label: sky.night };
  return { color: "#2A2940", label: sky.deep };
}

/** The time in Dehradun right now, on a stone the colour of its sky. */
export function Sky() {
  const hour = useIstHour();
  const { color, label } = skyOf(hour);
  const dark = hour !== null && (hour >= 20 || hour < 5);
  return (
    <div className="relative flex aspect-[4/3] w-[20rem] max-w-full items-center justify-center">
      <span
        className="stone absolute inset-0 transition-colors duration-(--d-max)"
        data-shape="c"
        style={{ background: color }}
        aria-hidden="true"
      />
      <div className={`relative text-center ${dark ? "text-ivory" : "text-ink"}`}>
        <p className="t-label opacity-70">{COPY.beyond.place}</p>
        <p className="t-display-l mt-1 text-[clamp(2.5rem,4.4vw,4.25rem)]">
          <LocalClock suffix={null} />
        </p>
        {/* reserved line, so the label arriving after hydration moves nothing */}
        <p className="t-voice mx-auto min-h-[1.4em] max-w-[13em] text-[0.95rem]">{label}</p>
      </div>
    </div>
  );
}
