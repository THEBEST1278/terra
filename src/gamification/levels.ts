/**
 * Player level from total XP. Each level takes 100 XP more than the last:
 * level 2 at 100 XP, 3 at 300, 4 at 600, 5 at 1,000, 10 at 4,500, 20 at 19,000.
 */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level, and needed to reach the next one. */
  intoLevel: number;
  toNext: number;
  /** 0–1 progress toward the next level. */
  progress: number;
}

export function levelFor(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  // Solve 50·n·(n−1) ≤ xp for the largest n.
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2));
  while (xpForLevel(level + 1) <= xp) level++;
  while (level > 1 && xpForLevel(level) > xp) level--;
  const start = xpForLevel(level);
  const span = xpForLevel(level + 1) - start;
  return { level, intoLevel: xp - start, toNext: span, progress: (xp - start) / span };
}
