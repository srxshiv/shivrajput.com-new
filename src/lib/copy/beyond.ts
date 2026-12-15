export const beyond = {
  place: "Dehradun",
  /** sky states for the local-time swatch, by hour in IST */
  sky: {
    dawn: "early. why are we awake",
    morning: "morning in Dehradun",
    afternoon: "afternoon in Dehradun",
    dusk: "golden hour over the hills",
    night: "night shift begins",
    deep: "deep night. peak commit hours",
  },
  vitals: ["plants alive: 2 of 3"],
  obsessionLabel: "currently fascinated by",
  lifeline: {
    title: "the anti-resume.",
    legend: { win: "win", start: "start", fail: "faceplant" },
  },
  interestsLabel: "Interests",
  memoriesLabel: "Memories",
  memoriesHint: "they move.",
  /** shown only while no memory has a photo */
  noPhotos: "shiv needs to raid his camera roll. soon.",
  shelf: {
    reading: "Reading",
    watching: "Watching",
    training: "Training",
    photographing: "Photographing",
  },
} as const;
