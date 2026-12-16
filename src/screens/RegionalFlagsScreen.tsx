import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable, GradientBackground, PrimaryButton } from "../components/ui/Primitives";
import { Flag } from "../components/ui/Flag";
import { RegionalFlagImage } from "../components/ui/RegionalFlagImage";
import { useTheme } from "../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE, fontFamily } from "../theme/tokens";
import { useSafeBack } from "../hooks/useSafeBack";
import { useT } from "../i18n/useT";
import { COUNTRIES } from "../data/countries";
import { REGIONAL_PACKS, regionalFlagName, type RegionalFlag } from "../data/regionalFlags";
import { buildRegionalRound, flagsInPack, type RegionalPack, type RegionalQuestion } from "../quiz/regionalFlags";
import { tapFeedback } from "../utils/haptics";

const COUNTRY_BY_CCA2 = new Map(COUNTRIES.map((c) => [c.cca2, c]));

type Phase = { kind: "setup" } | { kind: "playing"; questions: RegionalQuestion[]; index: number; chosen: string | null; missed: RegionalFlag[] } | { kind: "done"; total: number; missed: RegionalFlag[] };

/**
 * Regional Flags: states, provinces, regions and territories (Texas,
 * Bavaria, Gibraltar, Guam…). Pick a pack, then name ten flags. Standalone:
 * it doesn't touch country mastery or the review schedule.
 */
export default function RegionalFlagsScreen() {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const goBack = useSafeBack();
  const [pack, setPack] = useState<RegionalPack>("all");
  const [studying, setStudying] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "setup" });

  const name = (f: RegionalFlag) => regionalFlagName(f, t.lang);
  const packLabel = (p: RegionalPack) => {
    if (p === "all") return t("regional.packAll");
    if (p === "territories") return t("regional.packTerritories");
    const country = COUNTRY_BY_CCA2.get(flagsInPack(p)[0].country);
    return country ? t.country(country) : p;
  };
  const packFlags = useMemo(() => flagsInPack(pack), [pack]);
  const sortedPackFlags = useMemo(
    () => packFlags.slice().sort((a, b) => regionalFlagName(a, t.lang).localeCompare(regionalFlagName(b, t.lang), t.lang)),
    [packFlags, t.lang]
  );

  const start = () => setPhase({ kind: "playing", questions: buildRegionalRound(pack), index: 0, chosen: null, missed: [] });

  const header = (title: string, sub?: string) => (
    <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm }}>
      <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("regional.quit")}>
        <Ionicons name="close" size={26} color={colors.textPrimary} />
      </Pressable>
      <View style={{ flex: 1, alignItems: "center" }}>
        <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.section, { color: colors.textMuted }]} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>
        {sub ? <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 2 }]}>{sub}</Text> : null}
      </View>
      <View style={{ width: 26 }} />
    </View>
  );

  // ---- Setup: pick a pack ---------------------------------------------------
  if (phase.kind === "setup") {
    return (
      <GradientBackground>
        <SafeAreaView style={{ flex: 1 }}>
          {header(t("learn.regionalFlags"))}
          <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}>
            <Text style={[type.body, { color: colors.textMuted, textAlign: "center", marginBottom: space.lg }]}>{t("regional.intro")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm, justifyContent: "center" }}>
              {(["all", ...REGIONAL_PACKS] as RegionalPack[]).map((p) => {
                const selected = p === pack;
                const count = flagsInPack(p).length;
                return (
                  <Pressable
                    key={p}
                    onPress={() => {
                      tapFeedback();
                      setPack(p);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${packLabel(p)}, ${t("regional.flagCount", { count })}`}
                    style={{
                      borderRadius: 999,
                      borderWidth: 1.5,
                      borderColor: selected ? colors.accent : colors.border,
                      backgroundColor: selected ? colors.accent + "22" : colors.surfaceRaised,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text style={[type.bodySmall, { color: colors.textPrimary, fontFamily: fontFamily.bodySemiBold }]}>{packLabel(p)}</Text>
                    <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, fontSize: 11 }]}>
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <PrimaryButton label={t("regional.start")} onPress={start} style={{ marginTop: space.xl }} />

            <Pressable
              onPress={() => setStudying((s) => !s)}
              accessibilityRole="button"
              accessibilityState={{ expanded: studying }}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: space.lg, paddingVertical: space.sm, gap: 6 }}
            >
              <Ionicons name={studying ? "chevron-up" : "book-outline"} size={16} color={colors.accent} />
              <Text style={[type.bodySmall, { color: colors.accent, fontFamily: fontFamily.bodySemiBold }]}>
                {studying ? t("regional.hideStudy") : t("regional.study", { count: packFlags.length })}
              </Text>
            </Pressable>

            {studying && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: space.sm, rowGap: space.md }}>
                {sortedPackFlags.map((f) => (
                  <View key={f.id} style={{ width: "48%", alignItems: "center" }}>
                    <View style={{ height: 74, justifyContent: "center" }}>
                      <RegionalFlagImage id={f.id} maxWidth={120} maxHeight={74} />
                    </View>
                    <Text style={[type.bodySmall, { color: colors.textPrimary, textAlign: "center", marginTop: 4 }]}>{name(f)}</Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  // ---- Results -----------------------------------------------------------------
  if (phase.kind === "done") {
    const correct = phase.total - phase.missed.length;
    return (
      <GradientBackground>
        <SafeAreaView style={{ flex: 1 }}>
          {header(packLabel(pack))}
          <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", padding: space.xl }}>
            <Text style={{ fontSize: 56 }} accessible={false}>
              {phase.missed.length === 0 ? "🏆" : correct * 2 >= phase.total ? "🚩" : "🧭"}
            </Text>
            <Text
              style={[type.hero, { color: colors.textPrimary, marginTop: space.md, fontSize: 32 }]}
              accessibilityLabel={t("quiz.correctOutOf", { correct, total: phase.total })}
            >
              {correct} / {phase.total}
            </Text>
            {phase.missed.length === 0 ? (
              <Text style={[type.body, { color: colors.textMuted, marginTop: 4 }]}>{t("regional.allCorrect")}</Text>
            ) : (
              <View style={{ alignSelf: "stretch", marginTop: space.lg }}>
                <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.section, { color: colors.textMuted, marginBottom: space.sm }]}>
                  {t("regional.review").toUpperCase()}
                </Text>
                <View style={{ gap: space.sm }}>
                  {phase.missed.map((f) => (
                    <View
                      key={f.id}
                      style={{ flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surfaceRaised, borderRadius: radius.md, padding: space.sm }}
                    >
                      <View style={{ width: 64, alignItems: "center" }}>
                        <RegionalFlagImage id={f.id} maxWidth={64} maxHeight={42} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[type.body, { color: colors.textPrimary }]}>{name(f)}</Text>
                        <CountryLine cca2={f.country} />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
            <PrimaryButton label={t("regional.playAgain")} onPress={start} style={{ marginTop: space.xl, width: "100%" }} />
            <Pressable onPress={() => setPhase({ kind: "setup" })} accessibilityRole="button" style={{ marginTop: space.md, padding: space.sm }}>
              <Text style={[type.bodySmall, { color: colors.accent, fontFamily: fontFamily.bodySemiBold }]}>{t("regional.changePack")}</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  // ---- Playing -------------------------------------------------------------------
  const { questions, index, chosen } = phase;
  const q = questions[index];
  const answered = chosen != null;
  const gotIt = chosen === q.answer.id;
  const total = questions.length;

  const choose = (id: string) => {
    if (answered) return;
    tapFeedback();
    setPhase({ ...phase, chosen: id, missed: id === q.answer.id ? phase.missed : [...phase.missed, q.answer] });
  };
  const next = () => {
    if (index + 1 >= total) setPhase({ kind: "done", total, missed: phase.missed });
    else setPhase({ ...phase, index: index + 1, chosen: null });
  };

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        {header(packLabel(pack), `${index + 1} / ${total}`)}
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: total, now: index + (answered ? 1 : 0) }}
          style={{ height: 3, marginHorizontal: space.lg, marginTop: space.sm, borderRadius: 2, backgroundColor: colors.surfaceRaised, overflow: "hidden" }}
        >
          <View style={{ height: "100%", width: `${((index + (answered ? 1 : 0)) / total) * 100}%`, backgroundColor: colors.accent }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}>
          <View style={{ alignItems: "center", marginBottom: space.lg }}>
            <View style={{ height: 150, justifyContent: "center", marginVertical: space.sm }}>
              {/* Labelled neutrally: naming the place would read the answer aloud. */}
              <RegionalFlagImage key={q.answer.id} id={q.answer.id} maxWidth={240} maxHeight={150} label={t("quiz.flagToIdentify")} />
            </View>
            <Text accessibilityRole="header" style={[type.title, { color: colors.textPrimary, textAlign: "center", marginTop: space.md, fontSize: 24, lineHeight: 30 }]}>
              {t("regional.prompt")}
            </Text>
          </View>

          <View style={{ gap: space.sm }}>
            {q.choices.map((choice) => {
              const label = name(choice);
              const isChosen = chosen === choice.id;
              const revealCorrect = answered && choice.id === q.answer.id;
              const revealWrong = answered && isChosen && !revealCorrect;
              let borderColor: string = colors.border;
              let backgroundColor: string = colors.surfaceRaised;
              if (revealCorrect) {
                borderColor = colors.accentSecondary;
                backgroundColor = colors.accentSecondary + "22";
              } else if (revealWrong) {
                borderColor = colors.ember;
                backgroundColor = colors.ember + "22";
              }
              return (
                <AnimatedPressable
                  key={choice.id}
                  haptic={false}
                  disabled={answered}
                  onPress={() => choose(choice.id)}
                  accessibilityLabel={
                    revealCorrect ? t("quiz.choiceCorrectA11y", { choice: label }) : revealWrong ? t("quiz.choiceWrongA11y", { choice: label }) : label
                  }
                  accessibilityState={{ disabled: answered, selected: isChosen }}
                  style={{
                    borderRadius: radius.md,
                    borderWidth: 1.5,
                    borderColor,
                    backgroundColor,
                    paddingVertical: space.md,
                    paddingHorizontal: space.md,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={[type.body, { color: colors.textPrimary, flex: 1 }]}>{label}</Text>
                  {revealCorrect && <Ionicons name="checkmark-circle" size={20} color={colors.accentSecondary} />}
                  {revealWrong && <Ionicons name="close-circle" size={20} color={colors.ember} />}
                </AnimatedPressable>
              );
            })}
          </View>

          {answered && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                marginTop: space.lg,
                padding: space.md,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceRaised,
                borderLeftWidth: 3,
                borderLeftColor: gotIt ? colors.accentSecondary : colors.ember,
              }}
            >
              <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: gotIt ? colors.accentSecondary : colors.ember, marginBottom: 4, fontFamily: fontFamily.mono }]}>
                {(gotIt ? t("quiz.correct") : t("quiz.notQuite")).toUpperCase()}
              </Text>
              <Text style={[type.body, { color: colors.textPrimary, fontFamily: fontFamily.bodySemiBold }]}>{name(q.answer)}</Text>
              <CountryLine cca2={q.answer.country} />
            </View>
          )}
        </ScrollView>

        {answered && (
          <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
            <PrimaryButton label={index + 1 >= total ? t("quiz.seeResults") : t("common.next")} onPress={next} />
          </View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

/** The country a flag belongs to: its flag and name. */
function CountryLine({ cca2 }: { cca2: string }) {
  const { colors, type } = useTheme();
  const t = useT();
  const country = COUNTRY_BY_CCA2.get(cca2);
  if (!country) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
      <Flag cca2={cca2} width={18} />
      <Text style={[type.bodySmall, { color: colors.textMuted }]}>{t.country(country)}</Text>
    </View>
  );
}
