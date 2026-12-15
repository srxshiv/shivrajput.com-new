/**
 * The hero's skill constellation: four groups, each a bright node with its
 * technologies around it. Only technologies the portfolio backs up are here
 * (Redis and Nginx were asked for but appear nowhere in it, so they are not).
 *
 * Positions are percentages of the constellation's box, placed by hand so
 * the shape is organic rather than a grid. The line shown when a node is
 * pointed at comes from capabilities.ts (the evidence for that skill), so
 * nothing here is new copy.
 */
import { capabilities } from "./capabilities";

export type StarNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  /** which side of the dot the label sits on */
  side: "left" | "right" | "above" | "below";
  /** shown when the node is pointed at */
  note: string;
};

export type StarGroup = StarNode & { techs: StarNode[] };

/* the evidence for a skill, as written in capabilities.ts */
function evidence(name: string): string {
  for (const area of capabilities) {
    const item = area.items.find((i) => i.name === name);
    if (item) return item.evidence ?? item.context;
  }
  return "";
}
function summary(area: string): string {
  return capabilities.find((a) => a.area === area)?.summary ?? "";
}
const tech = (id: string, label: string, x: number, y: number, side: StarNode["side"], note: string): StarNode => ({
  id,
  label,
  x,
  y,
  side,
  note,
});

export const constellation: StarGroup[] = [
  {
    ...tech("frontend", "Frontend", 22, 26, "above", summary("Frontend engineering")),
    techs: [
      tech("react", "React", 6, 9, "right", evidence("React")),
      tech("nextjs", "Next.js", 37, 7, "right", evidence("Next.js")),
      tech("typescript", "TypeScript", 3, 38, "right", evidence("TypeScript")),
      tech("javascript", "JavaScript", 33, 41, "right", evidence("JavaScript")),
      tech("tailwind", "Tailwind CSS", 13, 52, "right", evidence("Tailwind CSS")),
    ],
  },
  {
    ...tech("backend", "Backend", 72, 22, "above", summary("Backend engineering")),
    techs: [
      tech("nodejs", "Node.js", 53, 5, "right", evidence("Node.js")),
      tech("nestjs", "NestJS", 93, 9, "left", evidence("NestJS")),
      tech("express", "Express.js", 95, 37, "left", evidence("Express")),
      tech("rest", "REST APIs", 63, 42, "right", summary("Backend engineering")),
    ],
  },
  {
    ...tech("databases", "Databases", 30, 76, "below", summary("Databases & data modeling")),
    techs: [
      tech("postgresql", "PostgreSQL", 8, 67, "right", evidence("PostgreSQL")),
      tech("mongodb", "MongoDB", 39, 93, "right", evidence("MongoDB")),
    ],
  },
  {
    ...tech("cloud", "Cloud & DevOps", 75, 72, "below", summary("Infrastructure & deployment")),
    techs: [
      tech("aws", "AWS", 59, 60, "right", "Lambda, SQS + EventBridge, S3 + CloudFront, IAM, ECS Fargate"),
      tech("docker", "Docker", 94, 61, "left", ""),
      tech("git", "Git", 92, 91, "left", evidence("Git")),
      tech("vercel", "Vercel", 66, 95, "right", evidence("Vercel")),
    ],
  },
];

/* the loose ring that joins the four groups */
export const groupLinks: [string, string][] = [
  ["frontend", "backend"],
  ["backend", "cloud"],
  ["cloud", "databases"],
  ["databases", "frontend"],
];
