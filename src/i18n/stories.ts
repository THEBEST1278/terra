import { COUNTRY_CONTENT } from "../data/countryContent";
import { STORY_CHUNKS } from "../data/stories";
import type { Story } from "../data/stories/types";
import type { Country, CountryContent } from "../types/country";
import type { Lang } from "./core";

/**
 * Country stories (history, culture, nature, food, landmarks, fun fact) in
 * the chosen language. English is the source; translations live in
 * src/data/stories/<lang>/ and line up with it item by item. Anything not
 * translated yet falls back to English, field by field.
 */
const STORIES: Partial<Record<Lang, Record<string, Story>>> = Object.fromEntries(
  Object.entries(STORY_CHUNKS).map(([lang, chunks]) => [lang, Object.assign({}, ...chunks)])
);

export function storyFor(countryId: string, lang: Lang): Story | undefined {
  return lang === "en" ? undefined : STORIES[lang]?.[countryId];
}

/** True when this country's stories are available in `lang` (always true for English). */
export function hasTranslatedStories(countryId: string, lang: Lang): boolean {
  return lang === "en" || Boolean(storyFor(countryId, lang));
}

export function localizedContent(countryId: string, lang: Lang): CountryContent | undefined {
  const en = COUNTRY_CONTENT[countryId];
  const s = storyFor(countryId, lang);
  if (!en || !s) return en;
  return {
    history: en.history?.map((e, i) => ({ year: e.year, label: s.h?.[i] ?? e.label })),
    culture: s.c || en.culture,
    nature: s.n || en.nature,
    food: en.food?.map((d, i) => ({ name: s.f?.[i]?.[0] || d.name, note: s.f?.[i]?.[1] || d.note })),
    landmarks: en.landmarks?.map((l, i) => ({ name: s.l?.[i]?.[0] || l.name, note: s.l?.[i]?.[1] || l.note })),
  };
}

export function localizedFunFact(country: Pick<Country, "id" | "funFact">, lang: Lang): string | undefined {
  return storyFor(country.id, lang)?.ff || country.funFact;
}
