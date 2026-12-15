/**
 * How each project's screenshot sits in a preview frame. Presentation only:
 * no titles, no copy, nothing that belongs in the database. Every preview
 * frame on the page has the same shape; this says which part of the
 * screenshot to keep when it is cropped to that shape. A project whose slug
 * is not listed here gets the standard treatment, so anything added in
 * /admin later still looks right.
 */

export type PlateMat = "light" | "dark";

export type PlateLayout = {
  /** aspect ratio of the uncropped screenshot, used in the case study */
  naturalRatio: string;
  /** which part of the screenshot stays in view when it is cropped (CSS object-position) */
  objectPosition: string;
  /** what shows while the image loads: dark for dark interfaces, light for light ones */
  mat: PlateMat;
  /** enlarge slightly from the top, to push something at the bottom edge out of frame */
  zoom?: number;
};

/* interfaces keep their top-left corner: that is where the name and the navigation are */
const STANDARD: PlateLayout = {
  naturalRatio: "16 / 9",
  objectPosition: "0% 0%",
  mat: "light",
};

export const PLATE_LAYOUTS: Record<string, PlateLayout> = {
  devsowl: {
    naturalRatio: "1.86 / 1",
    objectPosition: "0% 0%",
    mat: "dark",
  },
  "wispr-flow": {
    // anchored to the bottom, which crops the desktop window's title bar and buttons
    naturalRatio: "900 / 669",
    objectPosition: "50% 100%",
    mat: "dark",
  },
  uniwizz: {
    // a centred collage; zoomed a touch so the black bar under the page falls outside the frame
    naturalRatio: "16 / 9",
    objectPosition: "50% 0%",
    mat: "light",
    zoom: 1.045,
  },
};

export function plateFor(slug: string): PlateLayout {
  return PLATE_LAYOUTS[slug] ?? STANDARD;
}

/** The four paints, in the order projects wear them down the page. */
const PAINTS = ["cobalt", "coral", "lavender", "yellow"] as const;

/** The colour a project wears, from its position in the list. */
export function paintFor(index: number): (typeof PAINTS)[number] {
  return PAINTS[((index % PAINTS.length) + PAINTS.length) % PAINTS.length];
}
