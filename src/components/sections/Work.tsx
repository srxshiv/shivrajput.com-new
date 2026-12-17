import type { SectionEntry } from "@/lib/sections";
import type { Project } from "@/lib/types";
import { buildShowcase } from "@/lib/showcase";
import { WorkShowcase } from "./work/WorkShowcase";

/**
 * Selected work: an editorial list, with Advanced and Hobby behind one
 * switch (Hobby shown first). Advanced is MedikZo alone, from data.ts; every
 * project from the database is in Hobby (lib/showcase).
 */
export function Work({
  entry,
  projects,
  hasExperience = true,
}: {
  entry: SectionEntry;
  projects: Project[];
  hasExperience?: boolean;
}) {
  const { advanced, hobby } = buildShowcase(projects, { hasExperience });
  const titleId = `${entry.id}-title`;

  return (
    <section id={entry.id} aria-labelledby={titleId} className="relative mt-(--gap-l)">
      <WorkShowcase titleId={titleId} number={entry.number} label={entry.label} advanced={advanced} hobby={hobby} />
    </section>
  );
}
