/**
 * Scoring for Travel Route and Mystery Country, kept dependency-free so the
 * stats code, the games and the tests can all share it.
 */

/** XP per point. The activity log stores XP, so points = XP / this. */
export const XP_PER_GAME_POINT = 5;

/**
 * Travel Route: 3 points at par, 2 for a small detour, 1 for a bigger one,
 * 0 beyond that (or if you give up). Longer trips allow proportionally longer
 * detours: two or five extra moves on short routes, a quarter or 60% of par
 * on long ones (four or ten extra moves on a 16-border epic).
 */
export const ROUTE_MAX_POINTS = 3;
export function routePoints(moves: number, par: number): number {
  const extra = moves - par;
  if (extra <= 0) return 3;
  if (extra <= Math.max(2, Math.round(par * 0.25))) return 2;
  if (extra <= Math.max(5, Math.round(par * 0.6))) return 1;
  return 0;
}

/** Mystery Country: 6 points if solved from the first clue, one fewer per extra clue, never below 1 once solved. */
export const MYSTERY_MAX_POINTS = 6;
export function mysteryPoints(cluesShown: number): number {
  return Math.max(1, MYSTERY_MAX_POINTS + 1 - Math.max(1, cluesShown));
}
