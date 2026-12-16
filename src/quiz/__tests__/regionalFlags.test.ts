import { COUNTRIES } from "../../data/countries";
import { REGIONAL_FLAGS, REGIONAL_PACKS, regionalFlagName } from "../../data/regionalFlags";
import { REGIONAL_FLAG_IMAGES } from "../../data/regionalFlagImages";
import { LANGUAGES } from "../../i18n/core";
import { buildRegionalRound, flagsInPack, REGIONAL_ROUND_LENGTH, type RegionalPack } from "../regionalFlags";

/** Small deterministic RNG so failures reproduce. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe("regional flag data", () => {
  it("has an image for every flag and a flag for every image", () => {
    const ids = REGIONAL_FLAGS.map((f) => f.id).sort();
    expect(ids).toEqual(Object.keys(REGIONAL_FLAG_IMAGES).sort());
    for (const { ratio } of Object.values(REGIONAL_FLAG_IMAGES)) expect(ratio).toBeGreaterThan(1);
  });

  it("uses each id once", () => {
    const ids = REGIONAL_FLAGS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every flag a distinct name in every language", () => {
    for (const { code } of LANGUAGES) {
      const names = REGIONAL_FLAGS.map((f) => regionalFlagName(f, code).toLowerCase());
      const dupes = names.filter((n, i) => names.indexOf(n) !== i);
      expect({ code, dupes }).toEqual({ code, dupes: [] });
    }
  });

  it("links every flag to a country in the app", () => {
    const cca2 = new Set(COUNTRIES.map((c) => c.cca2));
    for (const f of REGIONAL_FLAGS) expect({ id: f.id, ok: cca2.has(f.country) }).toEqual({ id: f.id, ok: true });
  });

  it("includes the examples people ask for", () => {
    const names = new Set(REGIONAL_FLAGS.map((f) => f.name));
    for (const n of ["Texas", "Entre Ríos", "Gibraltar", "Guam", "Bavaria", "Quebec", "Puerto Rico", "Greenland"]) expect(names).toContain(n);
  });

  it("offers only packs big enough for a round", () => {
    for (const p of REGIONAL_PACKS) expect(flagsInPack(p).length).toBeGreaterThanOrEqual(8);
  });
});

describe("buildRegionalRound", () => {
  const packs: RegionalPack[] = ["all", ...REGIONAL_PACKS];

  it.each(packs)("builds a fair round for %s", (pack) => {
    for (let seed = 1; seed <= 25; seed++) {
      const round = buildRegionalRound(pack, seeded(seed));
      expect(round).toHaveLength(Math.min(REGIONAL_ROUND_LENGTH, flagsInPack(pack).length));
      expect(new Set(round.map((q) => q.answer.id)).size).toBe(round.length);
      for (const q of round) {
        if (pack !== "all") expect(q.answer.group).toBe(pack);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
        expect(q.choices.filter((c) => c.id === q.answer.id)).toHaveLength(1);
        // Wrong answers come from the same group whenever it has enough flags.
        if (flagsInPack(q.answer.group).length >= 4) expect(q.choices.every((c) => c.group === q.answer.group)).toBe(true);
      }
    }
  });

  it("still fills four choices for a flag whose group is tiny", () => {
    // Entre Ríos is the only Argentine flag; it shows up in "all" rounds.
    let seen = false;
    for (let seed = 1; seed <= 400 && !seen; seed++) {
      const q = buildRegionalRound("all", seeded(seed)).find((x) => x.answer.id === "AR-E");
      if (q) {
        seen = true;
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
      }
    }
    expect(seen).toBe(true);
  });
});
