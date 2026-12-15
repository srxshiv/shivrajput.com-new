/**
 * Formatting that must give the same answer on the server and in the browser.
 * The time zone is pinned, so a server in another region cannot shift a date.
 */
import type { NoteColor } from "./types";

const DATE = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

/** "30 Jul 2026" */
export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "" : DATE.format(date);
}

/** Reading time at 220 words a minute, never under one minute. */
export function readMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

/** The stored excerpt, or the opening of the body with markdown marks removed. */
export function excerptOf(excerpt: string | null, body: string): string {
  const stored = excerpt?.trim();
  if (stored) return stored;
  return body
    .replace(/[#*`>\-[\]()]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

export function youtubeId(url: string): string | null {
  const match =
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(
      url
    );
  return match?.[1] ?? null;
}

export const NOTE_COLORS: readonly NoteColor[] = [
  "butter",
  "mint",
  "sky",
  "blush",
  "lilac",
];

export function noteColor(value: string): NoteColor {
  return (NOTE_COLORS as readonly string[]).includes(value)
    ? (value as NoteColor)
    : "butter";
}

/** A stored tilt wins; otherwise a small one from the position. Never past ±5°. */
export function memoryRotation(stored: number, index: number): number {
  const raw = stored || ((index % 5) - 2) * 3.5;
  return Math.max(-5, Math.min(5, raw));
}

/** "06" */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
