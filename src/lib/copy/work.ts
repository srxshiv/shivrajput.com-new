export const work = {
  tabs: { advanced: "Advanced", hobby: "Hobby" },
  tabsLabel: "Choose which projects to show",
  more: "Details",
  less: "Close",
  /** when a project has no screenshot to show (MedikZo) */
  noImage: "no screenshots: it's healthcare software. the numbers are real.",
  caseStudy: "Explore case study",
  inExperience: "The full story, in Experience",
  live: "Live",
  source: "Source",
  /** story labels, used in the case study */
  labels: {
    challenge: "Problem",
    decision: "Decision",
    feature: "Built",
    metric: "Outcome",
    quirk: "Aside",
  },
  /** accessible name for a case-study link */
  openLabel: (title: string) => `Open case study: ${title}`,
  imageAlt: (title: string, summary: string) => `Screenshot of ${title}: ${summary}`,
} as const;
