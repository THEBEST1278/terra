import { QUIZ_LANGUAGES, QUIZ_LANGUAGE_BY_ID, type QuizLanguage } from "../data/languages";
import { LANGUAGE_TEXTS } from "../data/languageTexts";
import { nearestPointOfCountry } from "./locateHints";
import { shuffle, type Rng } from "../utils/random";

/**
 * Guess the Language: read a real sentence and tap a country where that
 * language is spoken. Three tries, scored like Find it (3 / 2 / 1 / 0).
 */

export const LANGUAGE_ROUND_LENGTH = 10;
/** How many of a round's sentences use a script other than Latin. Scripts are the fun part; Latin-script ones keep it honest. */
const NON_LATIN_PER_ROUND = 6;

export interface LanguageQuestion {
  languageId: string;
  /** Index into the language's sentences (and SENTENCE_MEANINGS). */
  sentenceIndex: number;
}

/** Languages with at least one usable sentence. */
export const PLAYABLE_LANGUAGES: QuizLanguage[] = QUIZ_LANGUAGES.filter((l) => LANGUAGE_TEXTS[l.id]?.sentences.some(Boolean));

function randomSentence(languageId: string, rng: Rng): number {
  const indexes = LANGUAGE_TEXTS[languageId].sentences.flatMap((s, i) => (s ? [i] : []));
  return indexes[Math.floor(rng() * indexes.length)];
}

/** Ten different languages, six of them in non-Latin scripts, in random order. */
export function buildLanguageRound(rng: Rng = Math.random): LanguageQuestion[] {
  const nonLatin = shuffle(
    PLAYABLE_LANGUAGES.filter((l) => l.script !== "latin"),
    rng
  ).slice(0, NON_LATIN_PER_ROUND);
  const latin = shuffle(
    PLAYABLE_LANGUAGES.filter((l) => l.script === "latin"),
    rng
  ).slice(0, LANGUAGE_ROUND_LENGTH - nonLatin.length);
  return shuffle([...nonLatin, ...latin], rng).map((l) => ({ languageId: l.id, sentenceIndex: randomSentence(l.id, rng) }));
}

export function sentenceOf(q: LanguageQuestion): { text: string; rtl: boolean } {
  const entry = LANGUAGE_TEXTS[q.languageId];
  return { text: entry.sentences[q.sentenceIndex] ?? "", rtl: entry.rtl };
}

/** Whether a tap (its country, or small countries right next to it) lands somewhere the language is spoken. */
export function isSpokenAt(languageId: string, tapped: string | null, nearbyIds: readonly string[] = []): boolean {
  const lang = QUIZ_LANGUAGE_BY_ID.get(languageId);
  if (!lang) return false;
  return (tapped != null && lang.countries.includes(tapped)) || nearbyIds.some((id) => lang.countries.includes(id));
}

/** The closest point of any country where the language is spoken, from a tap. */
export function nearestSpoken(languageId: string, from: [number, number]): { countryId: string; point: [number, number]; km: number } {
  const lang = QUIZ_LANGUAGE_BY_ID.get(languageId)!;
  let best: { countryId: string; point: [number, number]; km: number } | null = null;
  for (const id of lang.countries) {
    const n = nearestPointOfCountry(id, from);
    if (!best || n.km < best.km) best = { countryId: id, point: n.point, km: n.km };
  }
  return best!;
}
