import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { COUNTRIES } from "../../data/countries";
import { useTheme } from "../../theme/ThemeProvider";
import { fontFamily, DENSE_TEXT_MAX_SCALE } from "../../theme/tokens";
import { Globe, type GlobeGuess, type GlobeHighlight, type GlobeHit } from "../globe/Globe";
import { tapFeedback } from "../../utils/haptics";
import { compassName, distanceKm, initialBearing, LOCATE_MAX_TRIES, locatePoints, nearestPointOfCountry } from "../../quiz/locateHints";
import type { AnswerMeta, AnswerResult, Question } from "../../quiz/types";
import { useT } from "../../i18n/useT";

const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));
/** The label recorded when the player gives up — never a country name, so it always scores as a miss. */
export const SKIPPED_LABEL = "(skipped)";
const OCEAN_LABEL = "(open ocean)";
/** Ocean taps this close to an earlier miss count as the same guess. */
const REPEAT_OCEAN_KM = 150;

interface Props {
  question: Question;
  answered: AnswerResult | null;
  onSelect: (label: string, meta: AnswerMeta) => void;
}

interface Guess {
  tappedId: string | null; // the country tapped (null = open ocean)
  at: [number, number];
  km: number; // to the nearest edge of the target country
  bearing: number; // compass bearing from the tap toward the target
}


/**
 * "Find it on the globe": rotate the globe and tap where the country is.
 * Three tries per country; every miss says how far away it is and which way,
 * and points drop with each wrong try:
 * 3 / 2 / 1, or 0 once the tries run out. Tapping inside the outline — or on
 * the country's marker, which keeps small countries fair — counts.
 */
export function LocateCard({ question, answered, onSelect }: Props) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - space.lg * 2, height * 0.46, 460);
  // The globe's view spans the full screen width (taller than the globe too),
  // so zooming in fills the space instead of stopping at a box.
  const viewHeight = Math.min(size + space.xl, height * 0.48);
  const target = COUNTRY_BY_ID.get(question.countryId)!;
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [note, setNote] = useState<string | null>(null);
  // Mirrors `guesses` so two quick taps can't both count as the same try.
  const guessesRef = useRef<Guess[]>([]);
  const doneRef = useRef(false);

  useEffect(() => {
    guessesRef.current = [];
    doneRef.current = false;
    setGuesses([]);
    setNote(null);
  }, [question.id]);

  const finish = useCallback(
    (label: string, attempts: number) => {
      doneRef.current = true;
      onSelect(label, { attempts });
    },
    [onSelect]
  );

  const handleTap = useCallback(
    (hit: GlobeHit) => {
      if (answered || doneRef.current || !hit.lonLat) return; // ignore taps outside the globe
      const tries = guessesRef.current;
      tapFeedback();

      if (hit.countryId === target.id || hit.nearbyIds.includes(target.id)) {
        finish(t.country(target), tries.length + 1);
        return;
      }
      // Tapping a country (or a patch of ocean) you already tried doesn't cost another try.
      const lonLat = hit.lonLat;
      const repeat = tries.find((g) =>
        hit.countryId ? g.tappedId === hit.countryId : g.tappedId === null && distanceKm(g.at, lonLat) < REPEAT_OCEAN_KM
      );
      if (repeat) {
        const tried = hit.countryId ? COUNTRY_BY_ID.get(hit.countryId) : undefined;
        setNote(t("locate.alreadyTried", { where: tried ? t.country(tried) : t("locate.thatSpot") }));
        return;
      }

      const nearest = nearestPointOfCountry(target.id, hit.lonLat);
      const guess: Guess = {
        tappedId: hit.countryId,
        at: hit.lonLat,
        km: nearest.km,
        bearing: initialBearing(hit.lonLat, nearest.point),
      };
      const next = [...tries, guess];
      guessesRef.current = next;
      setGuesses(next);
      setNote(null);
      if (next.length >= LOCATE_MAX_TRIES) {
        const tapped = hit.countryId ? COUNTRY_BY_ID.get(hit.countryId) : undefined;
        finish(tapped ? t.country(tapped) : OCEAN_LABEL, next.length);
      }
    },
    [answered, target, finish, t]
  );

  const skip = useCallback(() => {
    if (answered || doneRef.current) return;
    finish(SKIPPED_LABEL, guessesRef.current.length);
  }, [answered, finish]);

  const highlights = useMemo<Record<string, GlobeHighlight>>(() => {
    const marks: Record<string, GlobeHighlight> = {};
    for (const g of guesses) if (g.tappedId) marks[g.tappedId] = "wrong";
    if (answered) marks[target.id] = "correct";
    return marks;
  }, [answered, guesses, target.id]);

  const globeGuesses = useMemo<GlobeGuess[]>(
    () => guesses.map((g) => ({ at: g.at })),
    [guesses]
  );

  const triesLeft = LOCATE_MAX_TRIES - guesses.length;
  const last = guesses[guesses.length - 1];
  const lastCountry = last?.tappedId ? COUNTRY_BY_ID.get(last.tappedId) : undefined;
  const lastName = last ? (lastCountry ? t.country(lastCountry) : t("locate.openOcean")) : null;
  const direction = last ? t(`compass.${compassName(last.bearing)}` as const) : "";
  const distance = last ? (last.km < 10 ? t("locate.under10km") : t("locate.km", { km: Math.round(last.km) })) : "";
  const points = answered?.points ?? locatePoints(Boolean(answered?.correct), answered?.attempts ?? guesses.length);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: "center", marginBottom: space.xs, paddingHorizontal: space.lg }}>
        <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted }]}>
          {t("locate.header").toUpperCase()}
        </Text>
        <Text accessibilityRole="header" style={[type.title, { color: colors.textPrimary, textAlign: "center", marginTop: 4 }]}>
          {t.country(target)}
        </Text>
        <View
          accessible
          accessibilityLabel={
            answered
              ? t("locate.pointsA11y", { points })
              : t("locate.triesA11y", { left: triesLeft, max: LOCATE_MAX_TRIES, points: locatePoints(true, guesses.length + 1) })
          }
          style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}
        >
          {Array.from({ length: LOCATE_MAX_TRIES }, (_, i) => {
            const used = i < guesses.length;
            const wasHit = answered?.correct && i === guesses.length;
            return (
              <View
                key={i}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: wasHit ? colors.accentSecondary : used ? colors.ember : answered ? "transparent" : colors.accent,
                  borderWidth: 1,
                  borderColor: wasHit ? colors.accentSecondary : used ? colors.ember : colors.accent,
                }}
              />
            );
          })}
          <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginLeft: 4 }]}>
            {(answered
              ? t(points === 1 ? "locate.plusPoint" : "locate.plusPoints", { points })
              : t("locate.worth", { points: locatePoints(true, guesses.length + 1) })
            ).toUpperCase()}
          </Text>
        </View>
      </View>

      <Globe
        size={size}
        width={width}
        height={viewHeight}
        highlights={highlights}
        guesses={globeGuesses}
        flyToCountryId={answered ? target.id : null}
        onTap={handleTap}
      />

      {!answered && last && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            marginTop: space.sm,
            marginHorizontal: space.lg,
            padding: space.md,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceRaised,
            borderLeftWidth: 3,
            borderLeftColor: colors.ember,
          }}
        >
          <View>
            <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.ember, marginBottom: 2 }]}>
              {t(triesLeft === 1 ? "locate.notQuiteTry" : "locate.notQuiteTries", { left: triesLeft }).toUpperCase()}
            </Text>
            <Text style={[type.body, { color: colors.textPrimary }]}>
              {t("locate.missHint", { place: lastName ?? "", country: t.country(target), distance, direction })}
            </Text>
          </View>
        </View>
      )}

      {!answered && note && (
        <Text style={[type.bodySmall, { color: colors.textMuted, textAlign: "center", marginTop: space.xs, paddingHorizontal: space.lg }]}>{note}</Text>
      )}

      {!answered && (
        <Pressable
          onPress={skip}
          accessibilityRole="button"
          accessibilityLabel={t("locate.showMeA11y", { country: t.country(target) })}
          hitSlop={8}
          style={{ alignSelf: "center", marginTop: space.sm, paddingVertical: space.xs, paddingHorizontal: space.md }}
        >
          <Text style={[type.bodySmall, { color: colors.textMuted, textDecorationLine: "underline" }]}>{t("locate.showMe")}</Text>
        </Pressable>
      )}

      {answered && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            marginTop: space.sm,
            marginHorizontal: space.lg,
            padding: space.md,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceRaised,
            borderLeftWidth: 3,
            borderLeftColor: answered.correct ? colors.accentSecondary : colors.ember,
          }}
        >
          <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: answered.correct ? colors.accentSecondary : colors.ember, marginBottom: 4, fontFamily: fontFamily.mono }]}>
            {(answered.correct
              ? (answered.attempts ?? 1) === 1
                ? t("locate.foundFirst", { points })
                : t("locate.foundOnTry", { attempt: answered.attempts ?? 1, points })
              : answered.chosenLabel === SKIPPED_LABEL
                ? t("locate.shown")
                : t("locate.outOfTries")
            ).toUpperCase()}
          </Text>
          {!answered.correct && <Text style={[type.body, { color: colors.textPrimary, marginBottom: 4 }]}>{t("locate.hereItIs")}</Text>}
          <Text style={[type.body, { color: colors.textSecondary }]}>{question.explanation}</Text>
        </View>
      )}
    </View>
  );
}
