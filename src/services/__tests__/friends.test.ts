import { addFriend, cleanName, parseFriends, recordMatch, removeFriend, sortFriends } from "../friends";
import { levelFor, xpForLevel } from "../../gamification/levels";

describe("friends", () => {
  it("adds friends once, by name", () => {
    let { friends, friend } = addFriend([], "  Ana  ", "🦊");
    expect(friend?.name).toBe("Ana");
    ({ friends } = addFriend(friends, "ana", "🐼"));
    expect(friends).toHaveLength(1);
    expect(addFriend(friends, "   ", "🐼").friend).toBeNull();
    expect(cleanName("a very long name that keeps on going")).toHaveLength(20);
  });

  it("keeps a head-to-head record, counting each challenge once", () => {
    let { friends, friend } = addFriend([], "Ana", "🦊");
    friends = recordMatch(friends, friend!.id, 24, 18, "AAAA0001");
    friends = recordMatch(friends, friend!.id, 24, 18, "AAAA0001"); // same code again
    friends = recordMatch(friends, friend!.id, 10, 21, "AAAA0002");
    friends = recordMatch(friends, friend!.id, 15, 15, "AAAA0003");
    expect(friends[0]).toMatchObject({ wins: 1, losses: 1, ties: 1 });
    expect(removeFriend(friends, friend!.id)).toEqual([]);
  });

  it("sorts by most recent match, and reads saved data defensively", () => {
    let { friends } = addFriend([], "Zoe", "🐧");
    let res = addFriend(friends, "Ben", "🦁");
    friends = recordMatch(res.friends, res.friend!.id, 1, 0, "X", new Date(2026, 0, 2));
    expect(sortFriends(friends).map((f) => f.name)).toEqual(["Ben", "Zoe"]);
    expect(parseFriends("nope")).toEqual([]);
    expect(parseFriends(JSON.stringify([{ id: "a", name: "Al" }, { name: "no id" }]))).toEqual([
      { id: "a", name: "Al", avatar: "🙂", wins: 0, losses: 0, ties: 0, codes: [], lastPlayedAt: null },
    ]);
  });
});

describe("levels", () => {
  it("needs 100 more XP for each level", () => {
    expect([1, 2, 3, 4, 5, 10].map(xpForLevel)).toEqual([0, 100, 300, 600, 1000, 4500]);
    expect(levelFor(0)).toEqual({ level: 1, intoLevel: 0, toNext: 100, progress: 0 });
    expect(levelFor(99).level).toBe(1);
    expect(levelFor(100).level).toBe(2);
    expect(levelFor(4499).level).toBe(9);
    expect(levelFor(4500)).toMatchObject({ level: 10, intoLevel: 0, toNext: 1000 });
    expect(levelFor(450).progress).toBeCloseTo(0.5);
  });
});
