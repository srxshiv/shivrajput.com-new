/**
 * Shapes the home page passes from the server to its components. Everything
 * here is serialisable: dates are already formatted strings, JSON columns are
 * already narrowed.
 */
import type { SiteSettings } from "./settings-shared";

export type { SiteSettings } from "./settings-shared";

export type StoryKind = "decision" | "feature" | "metric" | "challenge" | "quirk";

export type StoryItem = { kind: StoryKind; title: string; body: string };

export type Project = {
  id: string;
  slug: string;
  title: string;
  year: string;
  summary: string;
  detail: string;
  image: string | null;
  live: string | null;
  github: string | null;
  stack: string[];
  story: StoryItem[];
  /** "experiment" for small personal builds; set by the project's level in /admin */
  tier: ProjectTier;
};

export type ProjectTier = "featured" | "experiment";

export type Post = {
  id: string;
  slug: string;
  title: string;
  /** the stored excerpt, or the first 160 characters of the body */
  excerpt: string;
  imageUrl: string | null;
  body: string;
  dateLabel: string;
  dateISO: string;
  readMinutes: number;
};

export type Video = {
  id: string;
  title: string;
  url: string;
  note: string | null;
  youtubeId: string | null;
  dateLabel: string | null;
};

export type Memory = {
  id: string;
  imageUrl: string | null;
  caption: string;
  /** degrees, already resolved and clamped to ±5 */
  rotation: number;
};

export type NoteColor = "butter" | "mint" | "sky" | "blush" | "lilac";

export type GuestNote = {
  id: string;
  author: string | null;
  body: string;
  color: NoteColor;
  dateLabel: string;
  dateISO: string;
};

export type HomeData = {
  projects: Project[];
  posts: Post[];
  videos: Video[];
  memories: Memory[];
  notes: GuestNote[];
  settings: SiteSettings;
};
