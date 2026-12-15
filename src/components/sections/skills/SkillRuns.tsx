"use client";

import { Fragment, useState } from "react";
import type { CapabilityArea } from "@/lib/capabilities";
import { Stone, type Paint } from "@/components/ui/Stone";

const PAINTS: Paint[] = ["cobalt", "coral", "lavender", "yellow", "ink"];

type Shown = { area: number; text: string } | null;

/**
 * Each area is one loose run of names. A name with evidence behind it is set
 * in full ink; hovering, focusing or tapping it puts that evidence on the
 * line under the run, where the area's summary normally sits. Everything a
 * screen reader needs is in each name's label.
 */
export function SkillRuns({ areas, alsoLabel }: { areas: CapabilityArea[]; alsoLabel: string }) {
  const [shown, setShown] = useState<Shown>(null);

  return (
    <div className="flex flex-col gap-(--gap-block)">
      {areas.map((group, a) => {
        const caption = shown?.area === a ? shown.text : group.summary;
        return (
          <div key={group.area} className="grid-12 items-start gap-y-(--sp-4)">
            <h3 className="t-label col-span-full flex items-center gap-(--sp-3) pt-[0.9em] lg:col-span-3">
              <Stone paint={PAINTS[a % PAINTS.length]} shape="pebble" className="h-3 w-3.5 -rotate-12" />
              {group.area}
            </h3>
            <div className="col-span-full lg:col-start-4 lg:col-end-13">
              <p
                className="text-[clamp(1.5rem,3vw,3rem)] font-[380] leading-[1.22] tracking-[-0.02em]"
                onPointerLeave={() => setShown(null)}
              >
                {group.items.map((item, i) => {
                  const text = item.evidence ? `${item.name}: ${item.evidence}` : `${item.name}: ${alsoLabel}`;
                  const active = shown?.area === a && shown.text === text;
                  return (
                    <Fragment key={item.name}>
                      <button
                        type="button"
                        aria-label={`${item.name} (${item.context})${item.evidence ? `: ${item.evidence}` : ""}`}
                        onPointerEnter={() => setShown({ area: a, text })}
                        onFocus={() => setShown({ area: a, text })}
                        onBlur={() => setShown(null)}
                        onClick={() => setShown(active ? null : { area: a, text })}
                        className={`cursor-pointer rounded-sm text-left transition-colors duration-(--d-hover) hover:text-accent focus-visible:text-accent ${
                          active ? "text-accent" : item.evidence ? "text-foreground" : "text-faint"
                        }`}
                      >
                        {item.name}
                      </button>
                      {i < group.items.length - 1 && (
                        <span className="mx-[0.28em] text-line" aria-hidden="true">
                          /
                        </span>
                      )}
                    </Fragment>
                  );
                })}
              </p>
              {/* the caption: the summary, or the evidence for the name under the pointer */}
              <p className="t-voice mt-(--sp-4) min-h-[2.8em] max-w-[36em] text-muted" aria-hidden="true">
                {caption}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
