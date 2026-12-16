import React, { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { GradientBackground, PrimaryButton } from "../components/ui/Primitives";
import { Globe, type GlobeGuess, type GlobeHighlight, type GlobeHit } from "../components/globe/Globe";
import { Flag } from "../components/ui/Flag";
import { useTheme } from "../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE, fontFamily } from "../theme/tokens";
import { useSafeBack } from "../hooks/useSafeBack";
import { useT } from "../i18n/useT";
import { subregionName } from "../i18n/core";
import { COUNTRIES } from "../data/countries";
import { QUIZ_LANGUAGE_BY_ID } from "../data/languages";
import { SENTENCE_MEANINGS } from "../data/languageTexts";
import { buildLanguageRound, isSpokenAt, nearestSpoken, sentenceOf, type LanguageQuestion } from "../quiz/languageGuess";
import { compassName, distanceKm, initialBearing, LOCATE_MAX_POINTS, LOCATE_MAX_TRIES, locatePoints, pointToward } from "../quiz/locateHints";
import { tapFeedback } from "../utils/haptics";

const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));
const REPEAT_OCEAN_KM = 150;
const ARROW_LOOKAHEAD_DEG = 3;
/** Countries named on the reveal before "+N more". */
const MAX_NAMED = 5;

interface Guess {
  tappedId: string | null;
  at: [number, number];
  km: number;
  bearing: number;
  toward: [number, number] | null;
}

interface Outcome {
  languageId: string;
  found: boolean;
  /** The country tapped when found (the globe flies there). */
  foundAt: string | null;
  attempts: number;
  skipped: boolean;
  points: number;
}

/**
 * Guess the Language: a real sentence in its own script (no romanization),
 * and you tap a country where that language is spoken. Three tries per
 * sentence, with hints after each miss: how far and which way, then the
 * script or region. Scored like Find it, ten sentences a round.
 */
export default function LanguageGuessScreen() {
  const [round, setRound] = useState(() => buildLanguageRound());
  const [plays, setPlays] = useState(0);
  return (
    <LanguageGuessGame
      key={plays}
      round={round}
      onPlayAgain={() => {
        setRound(buildLanguageRound());
        setPlays((n) => n + 1);
      }}
    />
  );
}

function LanguageGuessGame({ round, onPlayAgain }: { round: LanguageQuestion[]; onPlayAgain: () => void }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const goBack = useSafeBack();
  const { width, height } = useWindowDimensions();
  const globeSize = Math.min(width - space.lg * 2, height * 0.36, 420);
  const globeHeight = Math.min(globeSize + space.md, height * 0.38);

  const [index, setIndex] = useState(0);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [finished, setFinished] = useState(false);
  const guessesRef = useRef<Guess[]>([]);
  const doneRef = useRef(false);

  const q = round[index];
  const language = QUIZ_LANGUAGE_BY_ID.get(q.languageId)!;
  const sentence = sentenceOf(q);
  const home = COUNTRY_BY_ID.get(language.countries[0]);
  const name = (id: string | null) => {
    const c = id ? COUNTRY_BY_ID.get(id) : undefined;
    return c ? t.country(c) : t("locate.openOcean");
  };

  const finish = useCallback(
    (o: Omit<Outcome, "languageId" | "points">) => {
      doneRef.current = true;
      const full: Outcome = { ...o, languageId: q.languageId, points: locatePoints(o.found, o.attempts) };
      setOutcome(full);
      setOutcomes((list) => [...list, full]);
    },
    [q.languageId]
  );

  const handleTap = useCallback(
    (hit: GlobeHit) => {
      if (doneRef.current || !hit.lonLat) return;
      tapFeedback();
      const tries = guessesRef.current;
      if (isSpokenAt(q.languageId, hit.countryId, hit.nearbyIds)) {
        const at = hit.countryId && language.countries.includes(hit.countryId) ? hit.countryId : (hit.nearbyIds.find((id) => language.countries.includes(id)) ?? null);
        finish({ found: true, foundAt: at, attempts: tries.length + 1, skipped: false });
        return;
      }
      const lonLat = hit.lonLat;
      const repeat = tries.find((g) => (hit.countryId ? g.tappedId === hit.countryId : g.tappedId === null && distanceKm(g.at, lonLat) < REPEAT_OCEAN_KM));
      if (repeat) {
        setNote(t("locate.alreadyTried", { where: hit.countryId ? name(hit.countryId) : t("locate.thatSpot") }));
        return;
      }
      const nearest = nearestSpoken(q.languageId, lonLat);
      const guess: Guess = {
        tappedId: hit.countryId,
        at: lonLat,
        km: nearest.km,
        bearing: initialBearing(lonLat, nearest.point),
        toward: pointToward(lonLat, nearest.point, ARROW_LOOKAHEAD_DEG),
      };
      const next = [...tries, guess];
      guessesRef.current = next;
      setGuesses(next);
      setNote(null);
      if (next.length >= LOCATE_MAX_TRIES) finish({ found: false, foundAt: null, attempts: next.length, skipped: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q.languageId, language, finish, t]
  );

  const skip = () => {
    if (doneRef.current) return;
    finish({ found: false, foundAt: null, attempts: guessesRef.current.length, skipped: true });
  };

  const next = () => {
    if (index + 1 >= round.length) {
      setFinished(true);
      return;
    }
    guessesRef.current = [];
    doneRef.current = false;
    setGuesses([]);
    setNote(null);
    setOutcome(null);
    setIndex(index + 1);
  };

  const highlights = useMemo<Record<string, GlobeHighlight>>(() => {
    const marks: Record<string, GlobeHighlight> = {};
    for (const g of guesses) if (g.tappedId) marks[g.tappedId] = "wrong";
    if (outcome) for (const id of language.countries) marks[id] = "correct";
    return marks;
  }, [guesses, outcome, language]);

  const globeGuesses = useMemo<GlobeGuess[]>(
    () => guesses.map((g, i) => ({ at: g.at, toward: !outcome && i === guesses.length - 1 ? g.toward : null })),
    [guesses, outcome]
  );

  const total = outcomes.reduce((a, o) => a + o.points, 0);

  // ---- Results ---------------------------------------------------------------
  if (finished) {
    const found = outcomes.filter((o) => o.found).length;
    return (
      <GradientBackground>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", padding: space.xl }}>
            <Text style={{ fontSize: 56 }} accessible={false}>
              {found >= 8 ? "🏆" : found >= 5 ? "🗣️" : "🧭"}
            </Text>
            <Text style={[type.hero, { color: colors.textPrimary, marginTop: space.md, fontSize: 32, textAlign: "center" }]}>
              {t("route.resultsTitle", { points: total, max: round.length * LOCATE_MAX_POINTS })}
            </Text>
            <Text style={[type.body, { color: colors.textMuted, marginTop: 4, textAlign: "center" }]}>
              {t("lang.resultsLine", { count: found, total: round.length })}
            </Text>
            <View style={{ alignSelf: "stretch", marginTop: space.lg, gap: 6 }}>
              {outcomes.map((o, i) => {
                const l = QUIZ_LANGUAGE_BY_ID.get(o.languageId)!;
                const c = COUNTRY_BY_ID.get(l.countries[0]);
                return (
                  <View
                    key={`${o.languageId}-${i}`}
                    style={{ flexDirection: "row", alignItems: "center", gap: space.sm, backgroundColor: colors.surfaceRaised, borderRadius: radius.md, padding: space.sm }}
                  >
                    {c && <Flag cca2={c.cca2} width={24} />}
                    <Text style={[type.body, { color: colors.textPrimary, flex: 1 }]}>{l.names[t.lang]}</Text>
                    <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: o.found ? colors.accentSecondary : colors.ember }]}>
                      {o.found ? `+${o.points}` : "0"}
                    </Text>
                    <Ionicons name={o.found ? "checkmark-circle" : "close-circle"} size={18} color={o.found ? colors.accentSecondary : colors.ember} />
                  </View>
                );
              })}
            </View>
            <PrimaryButton label={t("regional.playAgain")} onPress={onPlayAgain} style={{ marginTop: space.xl, width: "100%" }} />
            <Pressable onPress={goBack} accessibilityRole="button" style={{ marginTop: space.md, padding: space.sm }}>
              <Text style={[type.body, { color: colors.textMuted }]}>{t("common.done")}</Text>
            </Pressable>
            <Text style={[type.bodySmall, { color: colors.textMuted, textAlign: "center", marginTop: space.md, fontSize: 11 }]}>{t("lang.source")}</Text>
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  // ---- Playing -------------------------------------------------------------------
  const triesLeft = LOCATE_MAX_TRIES - guesses.length;
  const last = guesses[guesses.length - 1];
  const worth = locatePoints(true, guesses.length + 1);
  const len = sentence.text.length;
  const fontSize = len < 60 ? 22 : len < 140 ? 19 : 16;
  const scriptHint = t("lang.hintScript", { script: t(`script.${language.script}`) });
  const regionHint = home?.subregion ? t("lang.hintRegion", { region: subregionName(home.subregion, t.lang) }) : null;
  // Non-Latin scripts: the script first, then the region. Latin script: the region (the script says nothing).
  const hints = guesses.length === 0 ? [] : language.script === "latin" ? [regionHint] : guesses.length === 1 ? [scriptHint] : [scriptHint, regionHint];
  const spokenNames = language.countries.map((id) => name(id));
  const spokenList =
    spokenNames.length > MAX_NAMED ? `${spokenNames.slice(0, MAX_NAMED).join(", ")} ${t("lang.more", { count: spokenNames.length - MAX_NAMED })}` : spokenNames.join(", ");

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm }}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("lang.quit")}>
            <Ionicons name="close" size={26} color={colors.textPrimary} />
          </Pressable>
          <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, flex: 1, textAlign: "center" }]} numberOfLines={1}>
            {`${t("learn.languageGuess")} · ${index + 1}/${round.length}`.toUpperCase()}
          </Text>
          <Text style={[type.data, { color: colors.accent, minWidth: 26, textAlign: "right" }]} accessibilityLabel={t("locate.pointsA11y", { points: total })}>
            {total}
          </Text>
        </View>

        {/* The sentence. Shown as written, in its own script and direction. */}
        <View
          style={{
            marginHorizontal: space.lg,
            marginTop: space.md,
            padding: space.md,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceRaised,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginBottom: 6 }]}>
            {t("lang.prompt").toUpperCase()}
          </Text>
          <Text
            accessibilityLabel={`${t("lang.sentenceA11y")}: ${sentence.text}`}
            style={{
              color: colors.textPrimary,
              fontSize,
              lineHeight: Math.round(fontSize * 1.45),
              writingDirection: sentence.rtl ? "rtl" : "ltr",
              textAlign: sentence.rtl ? "right" : "left",
            }}
          >
            {sentence.text}
          </Text>
          <View
            accessible
            accessibilityLabel={
              outcome ? t("locate.pointsA11y", { points: outcome.points }) : t("locate.triesA11y", { left: triesLeft, max: LOCATE_MAX_TRIES, points: worth })
            }
            style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: space.sm }}
          >
            {Array.from({ length: LOCATE_MAX_TRIES }, (_, i) => {
              const used = i < guesses.length;
              const wasHit = outcome?.found && i === guesses.length;
              return (
                <View
                  key={i}
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: wasHit ? colors.accentSecondary : used ? colors.ember : outcome ? "transparent" : colors.accent,
                    borderWidth: 1,
                    borderColor: wasHit ? colors.accentSecondary : used ? colors.ember : colors.accent,
                  }}
                />
              );
            })}
            <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginLeft: 4 }]}>
              {(outcome
                ? t(outcome.points === 1 ? "locate.plusPoint" : "locate.plusPoints", { points: outcome.points })
                : `${t("locate.worth", { points: worth })} · ${t("lang.tapHint")}`
              ).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: space.sm }}>
          <Globe
            size={globeSize}
            width={width}
            height={globeHeight}
            highlights={highlights}
            guesses={globeGuesses}
            flyToCountryId={outcome ? (outcome.foundAt ?? language.countries[0]) : null}
            onTap={handleTap}
          />
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.sm }}>
          {!outcome && last && (
            <View
              accessibilityLiveRegion="polite"
              style={{ padding: space.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderLeftWidth: 3, borderLeftColor: colors.ember, flexDirection: "row", gap: space.md, alignItems: "center" }}
            >
              <View
                accessible
                accessibilityLabel={t("locate.directionA11y", { direction: t(`compass.${compassName(last.bearing)}` as const) })}
                style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}
              >
                <Ionicons name="arrow-up" size={22} color={colors.accentBright} style={{ transform: [{ rotate: `${last.bearing}deg` }] }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.ember, marginBottom: 2 }]}>
                  {t(triesLeft === 1 ? "locate.notQuiteTry" : "locate.notQuiteTries", { left: triesLeft }).toUpperCase()}
                </Text>
                <Text style={[type.bodySmall, { color: colors.textPrimary }]}>
                  {t("lang.missHint", {
                    place: name(last.tappedId),
                    distance: last.km < 10 ? t("locate.under10km") : t("locate.km", { km: Math.round(last.km) }),
                    direction: t(`compass.${compassName(last.bearing)}` as const),
                  })}
                </Text>
                {hints.filter(Boolean).map((h) => (
                  <Text key={h} style={[type.bodySmall, { color: colors.accent, marginTop: 4, fontFamily: fontFamily.bodySemiBold }]}>
                    {t("lang.hint")} · {h}
                  </Text>
                ))}
              </View>
            </View>
          )}
          {!outcome && note && <Text style={[type.bodySmall, { color: colors.textMuted, textAlign: "center" }]}>{note}</Text>}
          {!outcome && (
            <Pressable onPress={skip} accessibilityRole="button" hitSlop={8} style={{ alignSelf: "center", paddingVertical: space.xs, paddingHorizontal: space.md }}>
              <Text style={[type.bodySmall, { color: colors.textMuted, textDecorationLine: "underline" }]}>{t("locate.showMe")}</Text>
            </Pressable>
          )}

          {outcome && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                padding: space.md,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceRaised,
                borderLeftWidth: 3,
                borderLeftColor: outcome.found ? colors.accentSecondary : colors.ember,
              }}
            >
              <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: outcome.found ? colors.accentSecondary : colors.ember, marginBottom: 4, fontFamily: fontFamily.mono }]}>
                {(outcome.found
                  ? outcome.attempts === 1
                    ? t("locate.foundFirst", { points: outcome.points })
                    : t("locate.foundOnTry", { attempt: outcome.attempts, points: outcome.points })
                  : outcome.skipped
                    ? t("locate.shown")
                    : t("locate.outOfTries")
                ).toUpperCase()}
              </Text>
              <Text style={[type.title, { color: colors.textPrimary, fontSize: 22 }]}>{language.names[t.lang]}</Text>
              <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 2 }]}>
                {t(`script.${language.script}`)} · {t("lang.spokenIn", { countries: spokenList })}
              </Text>
              <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginTop: space.sm }]}>
                {t("lang.meaning").toUpperCase()}
              </Text>
              <Text style={[type.body, { color: colors.textPrimary, fontStyle: "italic", marginTop: 2 }]}>“{SENTENCE_MEANINGS[t.lang][q.sentenceIndex]}”</Text>
            </View>
          )}
        </ScrollView>

        {outcome && (
          <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
            <PrimaryButton label={index + 1 >= round.length ? t("quiz.seeResults") : t("common.next")} onPress={next} />
          </View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

