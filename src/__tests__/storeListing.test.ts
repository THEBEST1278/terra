import listing from "../../store/listing.json";
import appJson from "../../app.json";
import { LANGUAGES } from "../i18n/core";

/** Each store's character limits (Google Play and the App Store). */
const LIMITS = {
  appName: 30, // Play title and App Store name
  subtitle: 30, // App Store
  shortDescription: 80, // Play
  promotionalText: 170, // App Store
  keywords: 100, // App Store
  description: 4000, // both
  whatsNew: 500, // Play release notes (App Store allows more)
} as const;

type Field = keyof typeof LIMITS;
const listings = listing.listings as Record<string, Record<Field, string>>;

describe("store listing", () => {
  it("has a listing for every app language", () => {
    expect(Object.keys(listings).sort()).toEqual(LANGUAGES.map((l) => l.code).sort());
  });

  it.each(Object.entries(listings))("%s fits every store limit", (_lang, l) => {
    for (const field of Object.keys(LIMITS) as Field[]) {
      expect(typeof l[field]).toBe("string");
      expect(l[field].trim().length).toBeGreaterThan(0);
      expect([field, l[field].length <= LIMITS[field]]).toEqual([field, true]);
    }
  });

  it.each(Object.entries(listings))("%s keywords follow App Store rules", (_lang, l) => {
    // Comma-separated with no spaces after commas (spaces waste characters), no duplicates, not the app's own name.
    const words = l.keywords.split(",");
    expect(l.keywords).not.toMatch(/,\s/);
    expect(new Set(words).size).toBe(words.length);
    expect(words.map((w) => w.toLowerCase())).not.toContain("terra");
  });

  it("points to the published privacy policy and matches the app's IDs", () => {
    expect(listing.privacyPolicyUrl).toMatch(/^https:\/\/.+\/privacy\.html$/);
    expect(appJson.expo.ios.bundleIdentifier).toBe(appJson.expo.android.package);
  });
});
