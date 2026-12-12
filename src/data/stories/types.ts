/**
 * A translated country story, in the same shape and order as the English in
 * countryContent.ts (and the fun fact from countries.ts): h = history event
 * labels, c = culture, n = nature, f = [dish name, note], l = [landmark name,
 * note], ff = fun fact. Years and other numbers are copied unchanged.
 */
export interface Story {
  h?: string[];
  c?: string;
  n?: string;
  f?: [string, string][];
  l?: [string, string][];
  ff?: string;
}

export type StoryChunk = Record<string, Story>;
