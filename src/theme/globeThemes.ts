/**
 * Globe styles, unlocked by collecting passport stamps (completed
 * expeditions). "Classic" follows the app's light/dark theme; the others
 * recolor the ocean, land and borders.
 */
export type GlobeThemeId = "classic" | "cartoon" | "parchment" | "atlas" | "nightLights" | "aurora";

export interface GlobeTheme {
  id: GlobeThemeId;
  /** Passport stamps needed to unlock it. */
  unlockAt: number;
  /** Ocean radial gradient: lit side, middle, rim. */
  ocean?: [string, string, string];
  /** Land fill (countries without a data/highlight fill). */
  land?: string;
  landAlpha?: number;
  /** Borders, rim and graticule. */
  outline?: string;
  /** Border line width and opacity (defaults: thin and subtle). */
  borderWidth?: number;
  borderAlpha?: number;
  /** Raised land: a darker copy drawn just below each country, like a thick tile. */
  extrude?: string;
  /** A soft glow around the globe, like an atmosphere. */
  glow?: string;
  /** A light rim along every coast and border, under the border line. */
  rim?: string;
  /** Country names: dark text on a light halo, or light on dark (default: chosen from the ocean color). */
  labelStyle?: "dark" | "light";
  /** Two colors for the picker swatch. */
  swatch: [string, string];
}

export const GLOBE_THEMES: readonly GlobeTheme[] = [
  { id: "classic", unlockAt: 0, swatch: ["#0E1B29", "#C9A24B"] },
  {
    // Bright, toy-like: blue sea, raised green land, a glowing atmosphere. Free from the start.
    id: "cartoon",
    unlockAt: 0,
    ocean: ["#7ADBFF", "#2E9BEA", "#135FB8"],
    land: "#B8EE8C",
    landAlpha: 1,
    outline: "#4A6B43",
    borderWidth: 1.3,
    borderAlpha: 0.85,
    extrude: "#5E9E4C",
    glow: "#7FD8FF",
    rim: "#EAFFD6",
    labelStyle: "dark",
    swatch: ["#2E9BEA", "#B8EE8C"],
  },
  {
    id: "parchment",
    unlockAt: 1,
    ocean: ["#E6D3A3", "#CDB27A", "#8F7140"],
    land: "#F4E9CC",
    landAlpha: 0.9,
    outline: "#5B3A17",
    swatch: ["#CDB27A", "#5B3A17"],
  },
  {
    id: "atlas",
    unlockAt: 3,
    ocean: ["#CFEAF8", "#9CCDEB", "#5B98C6"],
    land: "#F2ECD3",
    landAlpha: 0.95,
    outline: "#2E5A7E",
    swatch: ["#9CCDEB", "#F2ECD3"],
  },
  {
    id: "nightLights",
    unlockAt: 5,
    ocean: ["#0F1E3C", "#07102A", "#030713"],
    land: "#18264A",
    landAlpha: 0.9,
    outline: "#FFCF6E",
    swatch: ["#07102A", "#FFCF6E"],
  },
  {
    id: "aurora",
    unlockAt: 10,
    ocean: ["#0F2C40", "#081A28", "#030B12"],
    land: "#0F2E30",
    landAlpha: 0.85,
    outline: "#5EF0B0",
    swatch: ["#081A28", "#5EF0B0"],
  },
];

export const GLOBE_THEME_BY_ID = new Map(GLOBE_THEMES.map((t) => [t.id, t]));

export function isGlobeThemeId(value: unknown): value is GlobeThemeId {
  return GLOBE_THEMES.some((t) => t.id === value);
}

export function isGlobeThemeUnlocked(id: GlobeThemeId, stampCount: number): boolean {
  return stampCount >= (GLOBE_THEME_BY_ID.get(id)?.unlockAt ?? Infinity);
}
