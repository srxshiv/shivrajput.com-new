/**
 * Everything the home page reads from the database, loaded once on the server.
 * The page is statically rendered and revalidated (see src/app/page.tsx), so
 * nothing here may touch cookies, headers or the request.
 *
 * Each query is guarded on its own: one failing table must not blank the page.
 * A fallback stays in the cached HTML until the next revalidation, so failures
 * are logged.
 */
import "server-only";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { projects as fallbackProjects } from "@/lib/data";
import {
  excerptOf,
  formatDate,
  memoryRotation,
  noteColor,
  readMinutes,
  youtubeId,
} from "@/lib/format";
import type {
  GuestNote,
  HomeData,
  Memory,
  Post,
  Project,
  StoryItem,
  StoryKind,
  Video,
} from "@/lib/types";

async function safe<T>(label: string, query: PromiseLike<T>, fallback: T): Promise<T> {
  try {
    return await query;
  } catch (error) {
    console.error(`[home] ${label} failed`, error);
    return fallback;
  }
}

const STORY_KINDS: readonly StoryKind[] = [
  "decision",
  "feature",
  "metric",
  "challenge",
  "quirk",
];

function toStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function toStory(value: unknown): StoryItem[] {
  if (!Array.isArray(value)) return [];
  const items: StoryItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const { kind, title, body } = raw as Record<string, unknown>;
    if (typeof title !== "string" || typeof body !== "string") continue;
    items.push({
      kind: STORY_KINDS.includes(kind as StoryKind) ? (kind as StoryKind) : "feature",
      title,
      body,
    });
  }
  return items;
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The static list in data.ts, used only when the table is empty or unreachable. */
function staticProjects(): Project[] {
  return fallbackProjects.map((project) => ({
    id: slugify(project.title),
    slug: slugify(project.title),
    title: project.title,
    year: project.year,
    summary: project.summary,
    detail: project.detail,
    image: project.image,
    live: project.live ?? null,
    github: project.github ?? null,
    stack: project.stack,
    story: [],
    tier: "featured",
  }));
}

async function loadProjects(): Promise<Project[]> {
  const rows = await safe(
    "projects",
    db.project.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        year: true,
        summary: true,
        detail: true,
        image: true,
        live: true,
        github: true,
        stack: true,
        story: true,
        level: true,
      },
    }),
    []
  );
  if (rows.length === 0) return staticProjects();
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    year: row.year,
    summary: row.summary,
    detail: row.detail,
    image: row.image || null,
    live: row.live || null,
    github: row.github || null,
    stack: toStrings(row.stack),
    story: toStory(row.story),
    // "beginner" in /admin means a small personal build: it goes with the experiments
    tier: row.level === "beginner" ? "experiment" : "featured",
  }));
}

async function loadPosts(): Promise<Post[]> {
  const rows = await safe(
    "posts",
    db.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        imageUrl: true,
        body: true,
        createdAt: true,
      },
    }),
    []
  );
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: excerptOf(row.excerpt, row.body),
    imageUrl: row.imageUrl || null,
    body: row.body,
    dateLabel: formatDate(row.createdAt),
    dateISO: row.createdAt.toISOString(),
    readMinutes: readMinutes(row.body),
  }));
}

async function loadVideos(): Promise<Video[]> {
  const rows = await safe(
    "videos",
    db.video.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      select: { id: true, title: true, url: true, note: true, publishedAt: true },
    }),
    []
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    url: row.url,
    note: row.note || null,
    youtubeId: youtubeId(row.url),
    dateLabel: row.publishedAt ? formatDate(row.publishedAt) : null,
  }));
}

async function loadMemories(): Promise<Memory[]> {
  const rows = await safe(
    "memories",
    db.memory.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      select: { id: true, imageUrl: true, caption: true, rotation: true },
    }),
    []
  );
  return rows.map((row, index) => ({
    id: row.id,
    imageUrl: row.imageUrl || null,
    caption: row.caption,
    rotation: memoryRotation(row.rotation, index),
  }));
}

async function loadNotes(): Promise<GuestNote[]> {
  const rows = await safe(
    "notes",
    db.visitorNote.findMany({
      where: { hidden: false },
      orderBy: { createdAt: "desc" },
      take: 120,
      select: { id: true, author: true, body: true, color: true, createdAt: true },
    }),
    []
  );
  return rows.map((row) => ({
    id: row.id,
    author: row.author || null,
    body: row.body,
    color: noteColor(row.color),
    dateLabel: formatDate(row.createdAt),
    dateISO: row.createdAt.toISOString(),
  }));
}

export async function getHomeData(): Promise<HomeData> {
  const [projects, posts, videos, memories, notes, settings] = await Promise.all([
    loadProjects(),
    loadPosts(),
    loadVideos(),
    loadMemories(),
    loadNotes(),
    getSettings(), // never throws
  ]);
  return { projects, posts, videos, memories, notes, settings };
}
