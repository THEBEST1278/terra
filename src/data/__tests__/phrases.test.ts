import { COUNTRIES } from "../countries";
import { PHRASES, phrasebooksFor } from "../phrases";

const ALL_LANGUAGES = new Set(COUNTRIES.flatMap((c) => c.languages ?? []));
const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}'ʻ’]+$/u;

describe("Language Lab phrases", () => {
  it("gives every country at least one language to practice", () => {
    const missing = COUNTRIES.filter((c) => phrasebooksFor(c.languages).books.length === 0).map((c) => c.id);
    expect(missing).toEqual([]);
  });

  it("only has phrasebooks for languages that are actually listed (no typos)", () => {
    expect(Object.keys(PHRASES).filter((l) => !ALL_LANGUAGES.has(l))).toEqual([]);
  });

  it("has all three phrases, with a pronunciation guide for non-Latin scripts", () => {
    for (const [language, book] of Object.entries(PHRASES)) {
      for (const [written, spoken] of [book.hello, book.goodbye, book.howAreYou]) {
        expect([language, written.trim().length > 0]).toEqual([language, true]);
        if (!LATIN.test(written)) expect([language, written, Boolean(spoken && LATIN.test(spoken))]).toEqual([language, written, true]);
        if (LATIN.test(written)) expect([language, written, spoken]).toEqual([language, written, undefined]);
      }
    }
  });

  it("covers most of the languages spoken anywhere", () => {
    expect(Object.keys(PHRASES).length).toBeGreaterThanOrEqual(110);
    const japan = phrasebooksFor(COUNTRIES.find((c) => c.id === "JPN")!.languages);
    expect(japan.books[0].phrases.hello).toEqual(["こんにちは", "Konnichiwa"]);
    const zimbabwe = phrasebooksFor(COUNTRIES.find((c) => c.id === "ZWE")!.languages);
    expect(zimbabwe.others).toContain("Zimbabwean Sign Language");
  });
});
