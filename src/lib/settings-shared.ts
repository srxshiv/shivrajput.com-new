/** Client-safe settings types + defaults (no Prisma import here). */

export type GithubAccount = {
  username: string;
  label: string;
  note: string;
};

export type SiteSettings = {
  /** page block id → visible? (missing = visible). Key names predate the redesign and are kept so stored settings keep working. */
  dock: Record<string, boolean>;
  github: { accounts: GithubAccount[] };
  /** the status line in the hero */
  status: string;
  /** "currently fascinated by", in Beyond code; hidden while the title is empty */
  obsession: { title: string; note: string };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  dock: {
    work: true,
    experience: true,
    letter: true,
    skills: true,
    terminal: true,
    contact: true,
    notes: true,
    blog: true,
    videos: true,
    /* Beyond code */
    story: true,
    memories: true,
    lifeline: true,
    hobbies: true,
  },
  github: {
    accounts: [
      {
        username: "srxshiv",
        label: "personal",
        note: "quiet lately — the green moved to work",
      },
      {
        username: "",
        label: "work",
        note: "where the office hours go",
      },
    ],
  },
  status: "Currently building at MedikZo",
  obsession: {
    title: "",
    note: "",
  },
};
