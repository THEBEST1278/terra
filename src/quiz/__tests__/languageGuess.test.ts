import { COUNTRIES } from "../../data/countries";
import { QUIZ_LANGUAGES, type Script } from "../../data/languages";
import { LANGUAGE_TEXTS, SENTENCE_KEYS, SENTENCE_MEANINGS } from "../../data/languageTexts";
import { LANGUAGES } from "../../i18n/core";
import { seededRng } from "../../utils/random";
import { buildLanguageRound, isSpokenAt, LANGUAGE_ROUND_LENGTH, nearestSpoken, PLAYABLE_LANGUAGES, sentenceOf } from "../languageGuess";

/** The Unicode script(s) each writing system's letters must come from. */
const SCRIPT_RE: Record<Script, RegExp> = {
  latin: /\p{Script=Latin}/u,
  cyrillic: /\p{Script=Cyrillic}/u,
  greek: /\p{Script=Greek}/u,
  armenian: /\p{Script=Armenian}/u,
  georgian: /\p{Script=Georgian}/u,
  hebrew: /\p{Script=Hebrew}/u,
  arabic: /\p{Script=Arabic}/u,
  thaana: /\p{Script=Thaana}/u,
  ethiopic: /\p{Script=Ethiopic}/u,
  devanagari: /\p{Script=Devanagari}/u,
  bengali: /\p{Script=Bengali}/u,
  gurmukhi: /\p{Script=Gurmukhi}/u,
  gujarati: /\p{Script=Gujarati}/u,
  kannada: /\p{Script=Kannada}/u,
  tamil: /\p{Script=Tamil}/u,
  telugu: /\p{Script=Telugu}/u,
  malayalam: /\p{Script=Malayalam}/u,
  sinhala: /\p{Script=Sinhala}/u,
  tibetan: /\p{Script=Tibetan}/u,
  thai: /\p{Script=Thai}/u,
  lao: /\p{Script=Lao}/u,
  khmer: /\p{Script=Khmer}/u,
  myanmar: /\p{Script=Myanmar}/u,
  chinese: /\p{Script=Han}/u,
  japanese: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  hangul: /\p{Script=Hangul}/u,
  syllabics: /\p{Script=Canadian_Aboriginal}/u,
};

describe("language data", () => {
  const ids = new Set(COUNTRIES.map((c) => c.id));

  it("links every language to real countries, with a home region for hints", () => {
    for (const l of QUIZ_LANGUAGES) {
      expect(l.countries.length).toBeGreaterThan(0);
      for (const c of l.countries) expect({ lang: l.id, c, ok: ids.has(c) }).toEqual({ lang: l.id, c, ok: true });
      expect(COUNTRIES.find((c) => c.id === l.countries[0])?.subregion).toBeTruthy();
    }
  });

  it("has several real sentences for every language", () => {
    expect(PLAYABLE_LANGUAGES).toHaveLength(QUIZ_LANGUAGES.length);
    for (const l of QUIZ_LANGUAGES) {
      const sentences = LANGUAGE_TEXTS[l.id].sentences.filter(Boolean) as string[];
      expect({ id: l.id, enough: sentences.length >= 4 }).toEqual({ id: l.id, enough: true });
      for (const s of sentences) {
        expect(s.length).toBeLessThanOrEqual(240);
        // A sentence, not a word (Chinese and Japanese have no spaces, so count characters too).
        expect(s.split(/\s+/).length > 2 || Array.from(s).length >= 8).toBe(true);
      }
    }
  });

  it("keeps every sentence in its own script, never romanized", () => {
    for (const l of QUIZ_LANGUAGES) {
      for (const s of LANGUAGE_TEXTS[l.id].sentences) {
        if (!s) continue;
        // Letters in the shared Common script (Navajo's glottal stop ʼ) belong to no one writing system.
        const letters = Array.from(s).filter((ch) => /\p{L}/u.test(ch) && !/\p{Script=Common}/u.test(ch));
        const native = letters.filter((ch) => SCRIPT_RE[l.script].test(ch)).length;
        expect({ id: l.id, share: native / letters.length >= 0.95 }).toEqual({ id: l.id, share: true });
      }
    }
  });

  it("marks right-to-left scripts", () => {
    for (const id of ["heb", "arb", "pes_1", "urd", "div"]) expect(LANGUAGE_TEXTS[id].rtl).toBe(true);
    expect(LANGUAGE_TEXTS.jpn.rtl).toBe(false);
  });

  it("has every sentence's meaning in the app's languages", () => {
    for (const { code } of LANGUAGES) {
      expect(SENTENCE_MEANINGS[code]).toHaveLength(SENTENCE_KEYS.length);
      for (const m of SENTENCE_MEANINGS[code]) expect(m.length).toBeGreaterThan(10);
    }
    expect(SENTENCE_MEANINGS.en[SENTENCE_KEYS.indexOf("13.2")]).toMatch(/leave any country/);
  });

  it("names every language distinctly in every app language", () => {
    for (const { code } of LANGUAGES) {
      const names = QUIZ_LANGUAGES.map((l) => l.names[code]);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe("rounds", () => {
  it("builds ten different languages, mostly in other scripts", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const round = buildLanguageRound(seededRng(seed));
      expect(round).toHaveLength(LANGUAGE_ROUND_LENGTH);
      expect(new Set(round.map((q) => q.languageId)).size).toBe(LANGUAGE_ROUND_LENGTH);
      const nonLatin = round.filter((q) => QUIZ_LANGUAGES.find((l) => l.id === q.languageId)!.script !== "latin");
      expect(nonLatin).toHaveLength(6);
      for (const q of round) expect(sentenceOf(q).text.length).toBeGreaterThan(0);
    }
  });

  it("accepts any country where the language is spoken", () => {
    expect(isSpokenAt("arb", "MAR")).toBe(true);
    expect(isSpokenAt("arb", "IRN")).toBe(false);
    expect(isSpokenAt("pes_1", "AFG")).toBe(true);
    expect(isSpokenAt("tir", "ERI")).toBe(true);
    expect(isSpokenAt("kor", "PRK")).toBe(true);
    expect(isSpokenAt("mlt", null, ["ITA", "MLT"])).toBe(true); // a tap right next to Malta
    expect(isSpokenAt("jpn", null)).toBe(false);
  });

  it("points a miss toward the nearest country that speaks it", () => {
    // From Paris, the nearest Russian-speaking country is Belarus or Russia, not Kyrgyzstan.
    const n = nearestSpoken("rus", [2.35, 48.85]);
    expect(["RUS", "BLR"]).toContain(n.countryId);
    expect(n.km).toBeGreaterThan(500);
  });
});
