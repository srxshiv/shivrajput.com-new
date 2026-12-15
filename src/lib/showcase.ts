/**
 * The Projects section's data, split into its two registers.
 *
 *   advanced  production-level work, shown in the sticky spotlight
 *   hobby     small personal builds, shown as a compact list
 *
 * A project from the database is "hobby" when its level in /admin is
 * "beginner"; everything else is "advanced". MedikZo is not a database
 * project (it lives in data.ts, audited), so it is added here as the first
 * advanced entry, with its figures standing in for the screenshot it cannot
 * have. Nothing in this file is new content: every string comes from the
 * database or from data.ts.
 */
import { experience, letter } from "./data";
import { pad2 } from "./format";
import { plateFor, type PlateLayout } from "./plates";
import type { Project } from "./types";

export type ShowcaseFigure = { value: string; label: string };

export type ShowcaseTarget =
  /** opens the case-study overlay */
  | { kind: "case-study"; slug: string }
  /** scrolls to another part of the page (MedikZo → Experience) */
  | { kind: "section"; href: string };

export type ShowcaseItem = {
  key: string;
  /** "01", "02"… counted across both lists */
  number: string;
  title: string;
  year: string;
  summary: string;
  detail: string;
  stack: string[];
  image: string | null;
  plate: PlateLayout;
  live: string | null;
  github: string | null;
  target: ShowcaseTarget | null;
  /** shown in place of a screenshot when there is none to show */
  figures?: ShowcaseFigure[];
};

export type Showcase = { advanced: ShowcaseItem[]; hobby: ShowcaseItem[] };

/** "ships across the stack: React, NestJS, PostgreSQL, AWS" → the four names */
function stackFromPostscript(): string[] {
  const line = letter.postscript.items.find((item) => item.includes(":"));
  if (!line) return [];
  return line
    .slice(line.indexOf(":") + 1)
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

function medikzo(hasExperience: boolean): Omit<ShowcaseItem, "number"> {
  return {
    key: "medikzo",
    title: experience.company,
    year: experience.period,
    summary: `${experience.role}, ${experience.product}`,
    detail: experience.blurb,
    stack: stackFromPostscript(),
    image: null,
    plate: plateFor("medikzo"),
    live: null,
    github: null,
    target: hasExperience ? { kind: "section", href: "#experience" } : null,
    figures: experience.impact.slice(0, 3),
  };
}

function fromProject(project: Project): Omit<ShowcaseItem, "number"> {
  return {
    key: project.slug,
    title: project.title,
    year: project.year,
    summary: project.summary,
    detail: project.detail,
    stack: project.stack,
    image: project.image,
    plate: plateFor(project.slug),
    live: project.live,
    github: project.github,
    target: { kind: "case-study", slug: project.slug },
  };
}

export function buildShowcase(projects: Project[], options: { hasExperience: boolean }): Showcase {
  const advanced = [
    medikzo(options.hasExperience),
    ...projects.filter((project) => project.tier === "featured").map(fromProject),
  ];
  const hobby = projects.filter((project) => project.tier === "experiment").map(fromProject);
  return {
    advanced: advanced.map((item, i) => ({ ...item, number: pad2(i + 1) })),
    hobby: hobby.map((item, i) => ({ ...item, number: pad2(advanced.length + i + 1) })),
  };
}
