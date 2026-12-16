import { REGIONAL_FLAGS, type RegionalFlag, type RegionalGroup } from "../data/regionalFlags";

/** A pack to play: one group, or "all" of them. */
export type RegionalPack = RegionalGroup | "all";

export const REGIONAL_ROUND_LENGTH = 10;
const CHOICES = 4;

export interface RegionalQuestion {
  /** The flag shown. */
  answer: RegionalFlag;
  /** Four flags (the answer among them) whose names are the choices, in display order. */
  choices: RegionalFlag[];
}

export function flagsInPack(pack: RegionalPack): RegionalFlag[] {
  return pack === "all" ? REGIONAL_FLAGS : REGIONAL_FLAGS.filter((f) => f.group === pack);
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Wrong answers for a flag. They come from the same group (Texas against
 * other US states, Gibraltar against other territories), so the choices can't
 * be told apart by country alone; a group too small to fill them (England,
 * Entre Ríos) is topped up from the rest.
 */
function distractors(answer: RegionalFlag, rng: () => number): RegionalFlag[] {
  const same = shuffled(REGIONAL_FLAGS.filter((f) => f.group === answer.group && f.id !== answer.id), rng);
  const picked = same.slice(0, CHOICES - 1);
  if (picked.length < CHOICES - 1) {
    const rest = shuffled(REGIONAL_FLAGS.filter((f) => f.group !== answer.group), rng);
    picked.push(...rest.slice(0, CHOICES - 1 - picked.length));
  }
  return picked;
}

/** A round: up to ten different flags from the pack, each with four choices. */
export function buildRegionalRound(pack: RegionalPack, rng: () => number = Math.random): RegionalQuestion[] {
  const answers = shuffled(flagsInPack(pack), rng).slice(0, REGIONAL_ROUND_LENGTH);
  return answers.map((answer) => ({ answer, choices: shuffled([answer, ...distractors(answer, rng)], rng) }));
}
