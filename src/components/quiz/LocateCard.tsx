import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { COUNTRIES } from "../../data/countries";
import { useTheme } from "../../theme/ThemeProvider";
import { fontFamily, DENSE_TEXT_MAX_SCALE } from "../../theme/tokens";
import type { GlobeGuess, GlobeHighlight, GlobeHit } from "../globe/Globe";
import { GlobeStage, StageCard, useStageChrome } from "../globe/GlobeStage";
import { Flag } from "../ui/Flag";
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
  /** The screen's own top bar (close, progress), floated over the globe above the prompt. */
  header?: React.ReactNode;
  /** Shown under the result once answered (the screen's Next button). */
  footer?: React.ReactNode;
}

interface Guess {
  tappedId: string | null; // the country tapped (null = open ocean)
  at: [number, number];
  km: number; // to the nearest edge of the target country
  bearing: number; // compass bearing from the tap toward the target
}


/**
 * "Find it on the globe": rotate the globe and tap where the country is.
 * The globe fills the screen; the prompt and results float over it, and the
 * camera swoops in on the answer and back out for the next one.
 * Three tries per country; every miss says how far away it is and which way,
 * and points drop with each wrong try:
 * 3 / 2 / 1, or 0 once the tries run out. Tapping inside the outline — or on
 * the country's marker, which keeps small countries fair — counts.
 */
export function LocateCard({ question, answered, onSelect, header, footer }: Props) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const chrome = useStageChrome();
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

  const promptCard = (
    <StageCard style={{ alignSelf: "center", alignItems: "center", marginTop: space.sm, paddingVertical: space.sm, paddingHorizontal: space.lg }}>
      <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.accent }]}>
        {t("locate.header").toUpperCase()}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: 4 }}>
        <Flag cca2={target.cca2} width={26} />
        <Text accessibilityRole="header" style={[type.title, { color: colors.textPrimary, textAlign: "center", fontSize: 22 }]}>
          {t.country(target)}
        </Text>
      </View>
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
                width: 18,
                height: 4,
                borderRadius: 2,
                backgroundColor: wasHit ? colors.accentSecondary : used ? colors.ember : answered ? colors.border : colors.accent,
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
    </StageCard>
  );

  return (
    <GlobeStage
      globe={{
        highlights,
        guesses: globeGuesses,
        flyToCountryId: answered ? target.id : null,
        zoomToCountry: true,
        onTap: handleTap,
      }}
      top={
        <>
          {header}
          {promptCard}
        </>
      }
      bottom={
        <View pointerEvents="box-none" style={{ gap: space.sm, paddingBottom: space.md }}>
          {!answered && note && (
            <View style={[chrome, { alignSelf: "center", borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: space.md, marginHorizontal: space.lg }]}>
              <Text style={[type.bodySmall, { color: colors.textSecondary, textAlign: "center" }]}>{note}</Text>
            </View>
          )}

          {!answered && last && (
            <StageCard accent={colors.ember} style={{ alignSelf: "center" }}>
              <View accessibilityLiveRegion="polite">
                <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.ember, marginBottom: 2 }]}>
                  {t(triesLeft === 1 ? "locate.notQuiteTry" : "locate.notQuiteTries", { left: triesLeft }).toUpperCase()}
                </Text>
                <Text style={[type.body, { color: colors.textPrimary }]}>
                  {t("locate.missHint", { place: lastName ?? "", country: t.country(target), distance, direction })}
                </Text>
              </View>
            </StageCard>
          )}

          {!answered && (
            <Pressable
              onPress={skip}
              accessibilityRole="button"
              accessibilityLabel={t("locate.showMeA11y", { country: t.country(target) })}
              hitSlop={8}
              style={[chrome, { alignSelf: "center", borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: space.md }]}
            >
              <Text style={[type.bodySmall, { color: colors.textMuted }]}>{t("locate.showMe")}</Text>
            </Pressable>
          )}

          {answered && (
            <StageCard accent={answered.correct ? colors.accentSecondary : colors.ember}>
              <View accessibilityLiveRegion="polite">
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
                <Text style={[type.bodySmall, { color: colors.textSecondary }]}>{question.explanation}</Text>
              </View>
            </StageCard>
          )}

          {footer}
        </View>
      }
    />
  );
}
