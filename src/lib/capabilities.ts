/**
 * What I work with, grouped by area, each with the evidence for it.
 * Every name, context and evidence line is carried over word for word from
 * the old skills list; the MedikZo summaries reuse the audited wording in
 * data.ts. No levels, no percentages: the evidence is the point.
 */
export type Capability = {
  name: string;
  /** a short label, not a sentence ("19", "production", "daily") */
  context: string;
  /** where it was used; absent for tools I am merely comfortable with */
  evidence?: string;
};

export type CapabilityArea = {
  area: string;
  summary: string;
  items: Capability[];
};

export const capabilities: CapabilityArea[] = [
  {
    area: "Frontend engineering",
    summary: "Wrote the largest share of four role-locked React consoles; architected their shared UI package.",
    items: [
      { name: "TypeScript", context: "daily driver", evidence: "everything I ship is typed, end to end" },
      { name: "React", context: "19", evidence: "led the agent console a 10-agent call center works in" },
      { name: "Next.js", context: "15", evidence: "SSR + caching — DevsOwl, Heyllo.ai, this site" },
      { name: "TanStack Query", context: "production", evidence: "optimistic mutations with rollback" },
      { name: "Ant Design", context: "production", evidence: "themed from shared CSS-variable tokens" },
      { name: "dnd-kit", context: "drag & drop", evidence: "catalog ordering for 726 doctors" },
      { name: "SVG charts", context: "hand-rolled", evidence: "the agent scorecard, no chart lib" },
      { name: "Tailwind CSS", context: "daily" },
      { name: "React Router", context: "lazy routes" },
      { name: "Vite", context: "build" },
      { name: "JavaScript", context: "fluent" },
      { name: "HTML/CSS", context: "fluent" },
    ],
  },
  {
    area: "Backend engineering",
    summary: "Architected the analytics API; developed webhook telephony across 160K+ webhook events.",
    items: [
      { name: "NestJS", context: "production", evidence: "analytics, recordings, handovers, feedback services" },
      { name: "Node.js", context: "lts" },
      { name: "Webhooks", context: "160K+ events", evidence: "telephony + signed n8n webhooks" },
      { name: "CASL", context: "extended", evidence: "ownership checks, self-scoped analytics" },
      { name: "JWT", context: "auth", evidence: "guards the call-recording stream" },
      { name: "Zod", context: "validated", evidence: "contracts + Heyllo.ai's structured LLM output" },
      { name: "GraphQL", context: "fan-out", evidence: "parallel queries for DevsOwl" },
      { name: "Rust", context: "learning fast", evidence: "built Wispr Flow's native layer with it" },
      { name: "Express", context: "comfortable" },
      { name: "Python", context: "comfortable" },
      { name: "C/C++", context: "comfortable" },
    ],
  },
  {
    area: "Databases & data modeling",
    summary: "3,800 lines of hand-written PostgreSQL, 80+ migrations, 25 purpose-built indexes. Constraints that keep data honest.",
    items: [
      { name: "PostgreSQL", context: "constraints first", evidence: "partial unique indexes, CHECKs, pg_trgm" },
      { name: "SQL", context: "production", evidence: "3,800 lines of analytics SQL: cohorts, percentiles" },
      { name: "TypeORM", context: "80+ migrations", evidence: "and an ORM bug fixed with a repair migration" },
      { name: "Prisma", context: "typed", evidence: "this site's backend" },
      { name: "Firebase", context: "auth + firestore" },
      { name: "MongoDB", context: "comfortable" },
    ],
  },
  {
    area: "Infrastructure & deployment",
    summary: "Workflow logic in AWS Lambda workers, a private recording pipeline on S3, console hosting in CloudFormation.",
    items: [
      { name: "AWS Lambda", context: "workflow logic", evidence: "recovery sweeps re-dispatch work within 2 min" },
      { name: "AWS SQS + EventBridge", context: "fifo + schedules", evidence: "fixed a FIFO dedup bug dropping re-sends" },
      { name: "AWS S3 + CloudFront", context: "private + OAC", evidence: "24K+ call recordings, never public" },
      { name: "CloudFormation", context: "s3 + cloudfront", evidence: "the recordings bucket + console hosting" },
      { name: "AWS IAM", context: "least privilege", evidence: "GitHub OIDC — no long-lived keys" },
      { name: "GitHub Actions", context: "oidc pipeline", evidence: "build → S3 sync → CDN invalidation" },
      { name: "AWS SSM", context: "parameter store", evidence: "fail-fast config on boot" },
      { name: "AWS ECS Fargate", context: "shipped onto", evidence: "13 releases via dev → main" },
      { name: "Vercel", context: "side projects", evidence: "and this site" },
      { name: "Linux", context: "daily" },
    ],
  },
  {
    area: "Tools & workflows",
    summary: "367 tests, the first shared integration-test harness, a regression test with every production fix.",
    items: [
      { name: "Jest", context: "367 tests", evidence: "+ the first integration-test harness" },
      { name: "Supertest", context: "api" },
      { name: "Vitest", context: "frontend" },
      { name: "Testing Library", context: "react" },
      { name: "n8n", context: "workflow automation", evidence: "two-way ClickUp sync, kept as code" },
      { name: "Xcode", context: "release builds", evidence: "7 App Store builds" },
      { name: "Git", context: "daily" },
      { name: "Turborepo", context: "monorepo" },
      { name: "Claude Code", context: "daily" },
      { name: "Bash", context: "scripting" },
    ],
  },
];
