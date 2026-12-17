/**
 * The hero's skill constellation: four groups, each a bright node with its
 * technologies around it. Only technologies the portfolio backs up are here
 * (Redis and Nginx were asked for but appear nowhere in it, so they are not).
 *
 * Positions are percentages of the constellation's box, placed by hand so
 * the shape is organic rather than a grid; the top-left corner is left open
 * for the information panel. Narrow screens get a taller box and their own
 * places and label sides (`m`), so labels never collide. `z` is depth, 0 (far) to 1 (near): it sets each
 * node's size and brightness and how far it moves with the pointer.
 *
 * The line shown when a node is pointed at comes from capabilities.ts (the
 * evidence for that skill), so nothing here is new copy.
 */
import { capabilities } from "./capabilities";

export type StarNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  /** which side of the dot the label sits on */
  side: "left" | "right" | "above" | "below";
  /** on narrow screens (under 640px) the figure is taller and narrower: its own place and label side */
  m: { x: number; y: number; side: StarNode["side"] };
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
const node = (
  id: string,
  label: string,
  [x, y, side]: [number, number, StarNode["side"]],
  z: number,
  note: string,
  [mx, my, mside]: [number, number, StarNode["side"]]
): StarNode => ({ id, label, x, y, z, side, note, m: { x: mx, y: my, side: mside } });

export const constellation: StarGroup[] = [
  {
    ...node("frontend", "Frontend", [21, 57, "above"], 0.85, summary("Frontend engineering"), [22, 48, "above"]),
    techs: [
      node("react", "React", [5, 37, "right"], 0.7, evidence("React"), [8, 30, "right"]),
      node("nextjs", "Next.js", [36, 41, "right"], 1, evidence("Next.js"), [38, 34, "right"]),
      node("typescript", "TypeScript", [6, 76, "below"], 0.5, evidence("TypeScript"), [6, 64, "right"]),
      node("javascript", "JavaScript", [29, 77, "right"], 0.6, evidence("JavaScript"), [32, 60, "right"]),
      node("tailwind", "Tailwind CSS", [12, 94, "right"], 0.35, evidence("Tailwind CSS"), [16, 80, "right"]),
    ],
  },
  {
    ...node("backend", "Backend", [60, 24, "above"], 0.9, summary("Backend engineering"), [64, 20, "above"]),
    techs: [
      node("nodejs", "Node.js", [48, 9, "above"], 0.5, evidence("Node.js"), [44, 8, "above"]),
      node("nestjs", "NestJS", [78, 6, "right"], 0.7, evidence("NestJS"), [86, 8, "above"]),
      node("express", "Express.js", [85, 31, "right"], 0.55, evidence("Express"), [90, 30, "below"]),
      node("rest", "REST APIs", [71, 42, "right"], 0.8, summary("Backend engineering"), [62, 41, "right"]),
    ],
  },
  {
    ...node("databases", "Databases", [53, 72, "below"], 0.7, summary("Databases & data modeling"), [56, 70, "below"]),
    techs: [
      node("postgresql", "PostgreSQL", [42, 93, "left"], 0.45, evidence("PostgreSQL"), [38, 92, "right"]),
      node("mongodb", "MongoDB", [62, 90, "right"], 0.55, evidence("MongoDB"), [64, 87, "right"]),
    ],
  },
  {
    ...node("cloud", "Cloud & DevOps", [85, 63, "below"], 0.85, summary("Infrastructure & deployment"), [84, 58, "below"]),
    techs: [
      node("aws", "AWS", [72, 56, "left"], 0.65, "Lambda, SQS + EventBridge, S3 + CloudFront, IAM, ECS Fargate", [70, 50, "left"]),
      node("docker", "Docker", [97, 46, "left"], 0.45, "", [95, 48, "left"]),
      node("git", "Git", [96, 88, "left"], 0.6, evidence("Git"), [94, 80, "left"]),
      node("vercel", "Vercel", [81, 95, "left"], 0.4, evidence("Vercel"), [88, 96, "left"]),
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
