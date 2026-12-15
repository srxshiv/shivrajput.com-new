/**
 * Every string the redesign introduces, keyed by section. Content that
 * already exists elsewhere stays there: site / letter / experience in data.ts,
 * the personal writing in human-data.ts, capabilities in capabilities.ts, and
 * projects, posts, videos, memories and settings in the database.
 */
import { hero } from "./hero";
import { about } from "./about";
import { work } from "./work";
import { experience } from "./experience";
import { capabilities } from "./capabilities";
import { beyond } from "./beyond";
import { writing } from "./writing";
import { contact } from "./contact";
import { chrome } from "./chrome";
import { dobby } from "./dobby";
import { overlays } from "./overlays";

export const COPY = {
  hero,
  about,
  work,
  experience,
  capabilities,
  beyond,
  writing,
  contact,
  chrome,
  dobby,
  overlays,
} as const;
