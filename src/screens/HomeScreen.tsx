import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeOut } from "react-native-reanimated";
import type { GlobeLayer } from "../components/globe/Globe";
import { GlobeStage, useStageChrome } from "../components/globe/GlobeStage";
import { MapLegend } from "../components/globe/MapLegend";
import { Flag } from "../components/ui/Flag";
import { CountrySearchSheet } from "../components/search/CountrySearchSheet";
import { useTheme } from "../theme/ThemeProvider";
import { useAppStore } from "../store/useAppStore";
import { COUNTRIES } from "../data/countries";
import { progressStore } from "../services/progressStore";
import { computeAllMastery } from "../quiz/mastery";
import type { Country } from "../types/country";
import { DENSE_TEXT_MAX_SCALE } from "../theme/tokens";
import { useT } from "../i18n/useT";

const LAYERS = [
  { key: "political", label: "home.layerBorders" },
  { key: "population", label: "home.layerPopulation" },
  { key: "density", label: "home.layerDensity" },
  { key: "mastery", label: "home.layerMastery" },
] as const satisfies readonly { key: GlobeLayer; label: string }[];
const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));

export default function HomeScreen() {
  const { colors, type, space } = useTheme();
  const t = useT();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [layer, setLayer] = useState<GlobeLayer>("political");
  const [masteryByCca3, setMasteryByCca3] = useState<Map<string, number>>(new Map());
  const recents = useAppStore((s) => s.recents);

  const chrome = useStageChrome();

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 4500);
    return () => clearTimeout(timer);
  }, []);

  // Refresh on focus, not just mount, so finishing a quiz and returning here
  // immediately lights up the mastery layer instead of showing stale state.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      progressStore
        .getAll()
        .then((records) => {
          if (cancelled) return;
          const byCountry = computeAllMastery(records);
          const scores = new Map<string, number>();
          byCountry.forEach((m, id) => scores.set(id, m.score));
          setMasteryByCca3(scores);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const goToCountry = useCallback(
    (cca3: string) => {
      setSearchOpen(false);
      router.push(`/country/${cca3}`);
    },
    [router]
  );

  const recentCountries = recents.map((id) => COUNTRY_BY_ID.get(id)).filter((c): c is Country => Boolean(c));

  return (
    <>
      <GlobeStage
        edges={["top"]}
        globe={{ layer, masteryByCca3, onSelectCountry: goToCountry }}
        top={
          <>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm }}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[type.hero, { color: colors.textPrimary, fontSize: 30 }]}>
              Terra
            </Text>
            <Text style={[type.subtitle, { color: colors.textMuted }]}>{t("home.tagline")}</Text>
          </View>
          <Pressable
            onPress={() => setSearchOpen(true)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("home.search")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              ...chrome,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="search" size={20} color={colors.accent} />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="radiogroup"
          style={{ flexGrow: 0, marginTop: space.sm, marginBottom: space.sm }}
          contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg, flexGrow: 1, justifyContent: "center" }}
        >
          {LAYERS.map((l) => {
            const active = layer === l.key;
            return (
              <Pressable
                key={l.key}
                onPress={() => setLayer(l.key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={t("home.layerA11y", { layer: t(l.label) })}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  backgroundColor: active ? colors.accent : chrome.backgroundColor,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.border,
                }}
              >
                <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: active ? colors.background : colors.textMuted }]}>{t(l.label).toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

            <MapLegend layer={layer} />
          </>
        }
        bottom={
          <View pointerEvents="box-none" style={{ paddingBottom: space.md }}>
          {showHint && (
            <Animated.View
              exiting={FadeOut.duration(400)}
              pointerEvents="none"
              style={{ alignItems: "center", marginBottom: space.sm }}
            >
              <Text style={[type.bodySmall, chrome, { color: colors.textMuted, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 12, overflow: "hidden" }]}>{t("home.hint")}</Text>
            </Animated.View>
          )}
        {recentCountries.length > 0 && (
          <View pointerEvents="box-none" style={{ paddingHorizontal: space.lg }}>
            <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.section, { color: colors.textMuted, marginBottom: space.sm, textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 4 }]}>{t("home.recents").toUpperCase()}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
              {recentCountries.slice(0, 6).map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => goToCountry(c.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t.country(c)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: colors.surfaceRaised,
                    borderRadius: 999,
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Flag cca2={c.cca2} width={20} style={{ marginRight: 6 }} />
                  <Text style={[type.bodySmall, { color: colors.textPrimary }]}>{t.country(c)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
          </View>
        }
      />

      <CountrySearchSheet visible={searchOpen} onClose={() => setSearchOpen(false)} onSelect={goToCountry} />
    </>
  );
}
