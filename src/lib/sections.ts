/**
 * Which sections the page renders, in order, and what they are called.
 * Client-safe: no server imports, so the nav and the palette can use the types.
 *
 * Visibility still comes from the "dock" map in site settings (same stored
 * keys as before the redesign, so /admin → Site keeps working). A key that is
 * missing counts as visible; only an explicit `false` hides.
 */
import type { HomeData } from "./types";
import { pad2 } from "./format";

export type SectionId =
  | "top"
  | "about"
  | "work"
  | "experience"
  | "capabilities"
  | "beyond"
  | "writing"
  | "contact";

export type SectionEntry = {
  id: SectionId;
  /** "01", "02"… counted over the sections actually rendered */
  number: string;
  /** the section's own heading */
  label: string;
  /** the short name used in the navigation */
  navLabel: string;
  /** true for the five main links the nav always shows; the rest open under "More" */
  inNav: boolean;
};

export type Visibility = {
  about: boolean;
  work: boolean;
  experience: boolean;
  capabilities: boolean;
  beyond: {
    story: boolean;
    lifeline: boolean;
    hobbies: boolean;
    memories: boolean;
    any: boolean;
  };
  writing: { posts: boolean; videos: boolean; notes: boolean; any: boolean };
};

export function resolveVisibility(data: HomeData): Visibility {
  const on = (key: string) => data.settings.dock[key] !== false;

  /* Taken off the page for now (Dec 2026, at Shiv's request): the personal
     "Beyond code" pages (story, anti-resume, interests, memories) and the
     blog and videos. The guestbook stays. The components and the switches in
     /admin are untouched; set these back to the switch values to return them. */
  const REMOVED = false;
  const beyond = {
    story: REMOVED && on("story"),
    lifeline: REMOVED && on("lifeline"),
    hobbies: REMOVED && on("hobbies"),
    memories: REMOVED && on("memories") && data.memories.length > 0,
  };
  const writing = {
    posts: REMOVED && on("blog") && data.posts.length > 0,
    videos: REMOVED && on("videos") && data.videos.length > 0,
    notes: on("notes"),
  };

  return {
    about: on("letter"),
    work: on("work"),
    experience: on("experience"),
    capabilities: on("skills"),
    beyond: {
      ...beyond,
      any: beyond.story || beyond.lifeline || beyond.hobbies || beyond.memories,
    },
    writing: { ...writing, any: writing.posts || writing.videos || writing.notes },
  };
}

export function resolveSections(data: HomeData): SectionEntry[] {
  const v = resolveVisibility(data);
  const guestbookOnly = !v.writing.posts && !v.writing.videos;

  const all: (Omit<SectionEntry, "number"> & { show: boolean })[] = [
    { id: "top", label: "Home", navLabel: "Home", inNav: true, show: true },
    { id: "about", label: "About", navLabel: "About", inNav: true, show: v.about },
    { id: "work", label: "Selected work", navLabel: "Projects", inNav: true, show: v.work },
    {
      id: "experience",
      label: "Experience",
      navLabel: "Experience",
      inNav: true,
      show: v.experience,
    },
    {
      id: "capabilities",
      label: "Skills",
      navLabel: "Skills",
      inNav: false,
      show: v.capabilities,
    },
    {
      id: "beyond",
      label: "Beyond code",
      navLabel: "Beyond code",
      inNav: false,
      show: v.beyond.any,
    },
    {
      id: "writing",
      label: guestbookOnly ? "Guestbook" : "Writing",
      navLabel: guestbookOnly ? "Sticky notes" : "Writing",
      inNav: false,
      show: v.writing.any,
    },
    { id: "contact", label: "Contact", navLabel: "Contact", inNav: true, show: true },
  ];

  return all
    .filter((section) => section.show)
    .map((section, index) => ({
      id: section.id,
      number: pad2(index + 1),
      label: section.label,
      navLabel: section.navLabel,
      inNav: section.inNav,
    }));
}

export function sectionById(
  sections: SectionEntry[],
  id: SectionId
): SectionEntry | undefined {
  return sections.find((section) => section.id === id);
}
