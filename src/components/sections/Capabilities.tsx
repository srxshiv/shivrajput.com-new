import type { SectionEntry } from "@/lib/sections";
import { capabilities } from "@/lib/capabilities";
import { COPY } from "@/lib/copy";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SkillRuns } from "./skills/SkillRuns";

/**
 * Skills, kept compact: five areas, each a run of names. No bars, no
 * percentages, no logos. What backs a name up appears when you point at it.
 */
export function Capabilities({ entry }: { entry: SectionEntry }) {
  const titleId = `${entry.id}-title`;
  const T = COPY.capabilities;
  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative pb-(--gap-l) pt-(--gap-s)">
      <div className="wrap">
        <Eyebrow id={titleId} number={entry.number} label={entry.label} paint="coral" />
        <div className="mt-(--sp-6) flex flex-wrap items-end justify-between gap-(--sp-5)">
          <p className="t-display-l max-w-[11em]">
            {T.title} <span className="t-turn text-accent">{T.titleTurn}</span>
          </p>
          <p className="t-voice pb-2 text-muted">{T.hint}</p>
        </div>
        <div className="mt-(--gap-s)">
          <SkillRuns areas={capabilities} alsoLabel={T.also} />
        </div>
      </div>
    </section>
  );
}
