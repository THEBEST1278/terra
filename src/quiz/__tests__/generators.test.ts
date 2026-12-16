import { COUNTRIES } from "../../data/countries";
import { COUNTRY_CONTENT } from "../../data/countryContent";
import { ELIGIBLE_POOLS, generateQuestion, isEligible } from "../generators";
import { normalizeName } from "../../utils/text";
import { QUIZ_CATEGORIES, isQuizCategory, type QuizCategory } from "../types";

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));
const byName = new Map(COUNTRIES.map((c) => [c.name.common, c]));
const CATEGORIES = QUIZ_CATEGORIES.map((c) => c.key);
const RUNS = 3; // generation is random; a few runs per pair catches most bad draws

describe.each(CATEGORIES)("%s questions", (category: QuizCategory) => {
  const pool = ELIGIBLE_POOLS[category];

  it("has a sizeable pool of eligible countries", () => {
    expect(pool.length).toBeGreaterThan(100);
  });

  it("generates fair questions for every eligible country", () => {
    for (const country of pool) {
      for (let run = 0; run < RUNS; run++) {
        const q = generateQuestion(category, country.id);
        const labels = q.choices.map((c) => c.label);

        expect(q.countryId).toBe(country.id);
        expect(q.category).toBe(category);
        if (category === "locate") {
          // Answered by tapping the globe: the only "choice" is the country itself.
          expect(q.choices).toEqual([{ label: country.name.common, correct: true }]);
          expect(q.promptVisual).toBe("globe");
          continue;
        }
        expect(labels).toHaveLength(4);
        expect(new Set(labels).size).toBe(4); // no duplicate choices
        expect(q.choices.filter((c) => c.correct)).toHaveLength(1);
        expect(labels.every((l) => l.trim().length > 0)).toBe(true);
      }
    }
  });
});

describe("answers are unambiguous", () => {
  it("never offers another currency the country also uses as a wrong answer", () => {
    for (const country of ELIGIBLE_POOLS.currency) {
      const own = new Set(country.currencies!.map((c) => c.name));
      for (let run = 0; run < RUNS; run++) {
        const q = generateQuestion("currency", country.id);
        for (const choice of q.choices) {
          if (!choice.correct) expect(own.has(choice.label)).toBe(false);
        }
        expect(q.choices.find((c) => c.correct)!.label).toBe(country.currencies![0].name);
      }
    }
  });

  it("only offers real neighbors as the answer and non-neighbors as distractors", () => {
    for (const country of ELIGIBLE_POOLS.neighbor) {
      const q = generateQuestion("neighbor", country.id);
      for (const choice of q.choices) {
        const other = byName.get(choice.label)!;
        expect(other).toBeDefined();
        expect(country.borders!.includes(other.id)).toBe(choice.correct);
      }
    }
  });

  it("never offers a country that shares the same landmark as a distractor", () => {
    for (const country of ELIGIBLE_POOLS.landmark) {
      for (let run = 0; run < RUNS; run++) {
        const q = generateQuestion("landmark", country.id);
        const itemName = q.promptLabel.replace(/^Which country is home to (.*)\?$/, "$1");
        for (const choice of q.choices) {
          if (choice.correct) continue;
          const other = byName.get(choice.label)!;
          const items = COUNTRY_CONTENT[other.id]?.landmarks ?? [];
          expect(items.map((i) => normalizeName(i.name))).not.toContain(normalizeName(itemName));
        }
      }
    }
  });

  it("has no food quiz (dishes stay on country pages only)", () => {
    expect(QUIZ_CATEGORIES.map((c) => c.key)).not.toContain("food");
    expect(isQuizCategory("food")).toBe(false);
  });

  it("never uses near-identical flags as distractors", () => {
    const lookalikes: [string, string][] = [
      ["TCD", "ROU"],
      ["IDN", "MCO"],
    ];
    for (const [a, b] of lookalikes) {
      for (let run = 0; run < 30; run++) {
        const labels = generateQuestion("flag", a).choices.map((c) => c.label);
        expect(labels).not.toContain(byId.get(b)!.name.common);
      }
    }
  });

});

describe("eligibility", () => {
  it("rejects unknown countries", () => {
    expect(isEligible("flag", "XXX")).toBe(false);
    expect(() => generateQuestion("flag", "XXX")).toThrow();
  });

  it("knows islands have no neighbor questions and microstates have no shape questions", () => {
    expect(isEligible("neighbor", "ISL")).toBe(false);
    expect(isEligible("shape", "VAT")).toBe(false);
    expect(isEligible("neighbor", "FRA")).toBe(true);
  });

  it("throws rather than produce a broken question for an ineligible pair", () => {
    expect(() => generateQuestion("neighbor", "ISL")).toThrow();
  });
});
