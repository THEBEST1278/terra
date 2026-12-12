import { kv } from "./kv";

/**
 * Friends: people you trade challenge codes with. There are no accounts, so
 * a friend is just a name (and an avatar) you save on this device, with your
 * head-to-head record. Each challenge code counts once per friend.
 */
export interface Friend {
  id: string;
  name: string;
  avatar: string;
  wins: number;
  losses: number;
  ties: number;
  /** Challenge codes already counted, newest last (capped). */
  codes: string[];
  lastPlayedAt: string | null;
}

export const MAX_FRIENDS = 50;
export const MAX_NAME_LENGTH = 20;
const MAX_CODES = 100;
const KEY = "terra:friends";

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

export function addFriend(friends: Friend[], name: string, avatar: string, now = new Date()): { friends: Friend[]; friend: Friend | null } {
  const clean = cleanName(name);
  if (!clean || friends.length >= MAX_FRIENDS) return { friends, friend: null };
  const existing = friends.find((f) => f.name.toLowerCase() === clean.toLowerCase());
  if (existing) return { friends, friend: existing };
  const friend: Friend = { id: `f${now.getTime().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`, name: clean, avatar, wins: 0, losses: 0, ties: 0, codes: [], lastPlayedAt: null };
  return { friends: [...friends, friend], friend };
}

export function removeFriend(friends: Friend[], id: string): Friend[] {
  return friends.filter((f) => f.id !== id);
}

/** Counts a finished challenge against a friend. The same code never counts twice. */
export function recordMatch(friends: Friend[], id: string, mine: number, theirs: number, code: string, now = new Date()): Friend[] {
  return friends.map((f) => {
    if (f.id !== id || f.codes.includes(code)) return f;
    return {
      ...f,
      wins: f.wins + (mine > theirs ? 1 : 0),
      losses: f.losses + (mine < theirs ? 1 : 0),
      ties: f.ties + (mine === theirs ? 1 : 0),
      codes: [...f.codes, code].slice(-MAX_CODES),
      lastPlayedAt: now.toISOString(),
    };
  });
}

/** Most recently played first, then alphabetical. */
export function sortFriends(friends: Friend[]): Friend[] {
  return [...friends].sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? "") || a.name.localeCompare(b.name));
}

export function parseFriends(raw: string | null): Friend[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter((f): f is Friend => typeof f?.id === "string" && typeof f?.name === "string")
      .map((f) => ({
        id: f.id,
        name: cleanName(f.name),
        avatar: typeof f.avatar === "string" ? f.avatar : "🙂",
        wins: Number(f.wins) || 0,
        losses: Number(f.losses) || 0,
        ties: Number(f.ties) || 0,
        codes: Array.isArray(f.codes) ? f.codes.filter((c) => typeof c === "string") : [],
        lastPlayedAt: typeof f.lastPlayedAt === "string" ? f.lastPlayedAt : null,
      }));
  } catch {
    return [];
  }
}

export const friendsStore = {
  async load(): Promise<Friend[]> {
    return parseFriends(await kv.getItemAsync(KEY));
  },
  async save(friends: Friend[]): Promise<void> {
    await kv.setItemAsync(KEY, JSON.stringify(friends));
  },
};
