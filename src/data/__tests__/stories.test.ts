import { COUNTRY_CONTENT } from "../countryContent";
import { COUNTRIES } from "../countries";
import { STORY_CHUNKS } from "../stories";
import type { Story } from "../stories/types";

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));
/** Years and other numbers of 3+ digits, ignoring thousands separators ("1,600" = "1.600" = "1 600"). */
const bigNumbers = (s: string) => (s.replace(/(\d)[,.\s  ](?=\d{3}(?!\d))/g, "$1").match(/\d{3,}/g) ?? []).sort();

describe.each(Object.keys(STORY_CHUNKS))("%s country stories", (lang) => {
  const stories: Record<string, Story> = Object.assign({}, ...STORY_CHUNKS[lang]);

  it("covers every country", () => {
    expect(COUNTRIES.map((c) => c.id).filter((id) => !stories[id])).toEqual([]);
  });

  it("lines up with the English, item by item, keeping every year and number", () => {
    for (const [id, s] of Object.entries(stories)) {
      const en = COUNTRY_CONTENT[id];
      expect([id, Boolean(byId.get(id))]).toEqual([id, true]);
      const pairs: [string, string, string | undefined][] = [];
      (en?.history ?? []).forEach((e, i) => pairs.push([`${id} history ${i}`, e.label, s.h?.[i]]));
      expect([id, s.h?.length ?? 0]).toEqual([id, en?.history?.length ?? 0]);
      if (en?.culture) pairs.push([`${id} culture`, en.culture, s.c]);
      if (en?.nature) pairs.push([`${id} nature`, en.nature, s.n]);
      expect([id, s.f?.length ?? 0, s.l?.length ?? 0]).toEqual([id, en?.food?.length ?? 0, en?.landmarks?.length ?? 0]);
      (en?.food ?? []).forEach((d, i) => pairs.push([`${id} food ${i}`, d.note, s.f?.[i]?.[1]]));
      (en?.landmarks ?? []).forEach((l, i) => pairs.push([`${id} landmark ${i}`, l.note, s.l?.[i]?.[1]]));
      const funFact = byId.get(id)?.funFact;
      if (funFact) pairs.push([`${id} fun fact`, funFact, s.ff]);
      for (const [where, english, translated] of pairs) {
        expect([where, typeof translated === "string" && translated.trim().length > 0]).toEqual([where, true]);
        expect([where, bigNumbers(translated!)]).toEqual([where, bigNumbers(english)]);
      }
      for (const [name] of [...(s.f ?? []), ...(s.l ?? [])]) expect([id, name.trim().length > 0]).toEqual([id, true]);
    }
  });
});
