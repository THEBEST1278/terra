import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { GradientBackground, PrimaryButton } from "../components/ui/Primitives";
import { ActivityHeatmap } from "../components/gamification/ActivityHeatmap";
import { ContinentBarChart } from "../components/gamification/ContinentBarChart";
import { AchievementCard } from "../components/gamification/AchievementCard";
import { useTheme } from "../theme/ThemeProvider";
import { fontFamily, DENSE_TEXT_MAX_SCALE } from "../theme/tokens";
import { computeStats, HEATMAP_DAYS } from "../services/activityStore";
import { achievementStore } from "../services/achievementStore";
import { ACHIEVEMENTS } from "../gamification/achievements";
import type { StatsSnapshot, UnlockedAchievement } from "../gamification/types";
import { useT } from "../i18n/useT";
import { FriendsCard } from "../components/profile/FriendsCard";
import { NameAvatarSheet } from "../components/profile/ProfileEditSheet";
import { DEFAULT_AVATAR } from "../components/profile/avatars";
import { friendsStore, type Friend } from "../services/friends";
import { levelFor } from "../gamification/levels";
import { checkForNewStamps, loadStamps, type Stamp } from "../gamification/passport";
import { EXPEDITIONS } from "../gamification/expeditions";
import { PassportStamps } from "../components/gamification/Passport";
import { achievementDescription, achievementTitle } from "../i18n/catalog";
import { localeFor, type TranslationKey } from "../i18n/core";
import { useAppStore } from "../store/useAppStore";

const TIER_RANK = { gold: 0, silver: 1, bronze: 2 } as const;
const GRID_GAP = 8;

export default function ProfileScreen() {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const [stats, setStats] = useState<StatsSnapshot | null>(null);
  const [unlocked, setUnlocked] = useState<Map<string, UnlockedAchievement>>(new Map());
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [gridWidth, setGridWidth] = useState(0);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const profileName = useAppStore((s) => s.profileName);
  const profileAvatar = useAppStore((s) => s.profileAvatar);
  const setProfile = useAppStore((s) => s.setProfile);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setError(false);
      Promise.all([
        computeStats(),
        achievementStore.getUnlocked(),
        // Catch up on any expedition completed since the last check, then read the passport.
        checkForNewStamps()
          .catch(() => [])
          .then(() => loadStamps()),
        friendsStore.load().catch(() => [] as Friend[]),
      ])
        .then(([s, list, passport, savedFriends]) => {
          if (cancelled) return;
          setFriends(savedFriends);
          setStats(s);
          // Only achievements that still exist (World Foodie went with the food quiz).
          setUnlocked(new Map(list.filter((u) => ACHIEVEMENTS.some((a) => a.id === u.achievementId)).map((u) => [u.achievementId, u])));
          setStamps(passport);
        })
        .catch((err) => {
          if (__DEV__) console.warn("Failed to load profile:", err);
          if (!cancelled) setError(true);
        });
      return () => {
        cancelled = true;
      };
    }, [reloadKey])
  );

  if (!stats) {
    return (
      <GradientBackground>
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl }}>
          <Text style={[type.body, { color: colors.textMuted, textAlign: "center" }]}>
            {error ? t("profile.loadError") : t("common.loading")}
          </Text>
          {error && <PrimaryButton label={t("common.tryAgain")} onPress={() => setReloadKey((k) => k + 1)} style={{ marginTop: space.lg, alignSelf: "stretch" }} />}
        </SafeAreaView>
      </GradientBackground>
    );
  }

  // Unlocked first (most recent first), then locked ones from gold to bronze.
  const sortedAchievements = [...ACHIEVEMENTS].sort((a, b) => {
    const ua = unlocked.get(a.id);
    const ub = unlocked.get(b.id);
    if (ua && ub) return ub.unlockedAt.localeCompare(ua.unlockedAt);
    if (ua || ub) return ua ? -1 : 1;
    return TIER_RANK[a.tier] - TIER_RANK[b.tier];
  });
  const selected = selectedId ? ACHIEVEMENTS.find((a) => a.id === selectedId) : null;
  const selectedUnlock = selected ? unlocked.get(selected.id) : undefined;
  const columns = gridWidth >= 560 ? 5 : 3;
  const cardWidth = gridWidth ? Math.floor((gridWidth - GRID_GAP * (columns - 1)) / columns) : 0;

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}>
          <ProfileHeader totalXp={stats.totalXp} onEdit={() => setEditing(true)} />

          <View style={{ flexDirection: "row", gap: space.sm, marginBottom: space.lg }}>
            <Stat icon="flame" value={String(stats.currentStreak)} label={t("profile.dayStreak")} />
            <Stat icon="trophy" value={`${unlocked.size}`} label={t("profile.achievements")} />
            <Stat icon="locate" value={stats.totalAnswered ? `${stats.accuracy}%` : "—"} label={t("learn.accuracy")} />
          </View>

          <SectionLabel text={friends.length ? t("friends.titleCount", { count: friends.length }) : t("friends.title")} />
          <FriendsCard
            friends={friends}
            onChange={(next) => {
              setFriends(next);
              friendsStore.save(next).catch(() => {});
            }}
          />

          <SectionLabel text={t("profile.lastWeeks", { weeks: Math.round(HEATMAP_DAYS / 7) })} />
          <Card>
            <View style={{ alignItems: "center" }}>
              <ActivityHeatmap data={stats.heatmap} />
            </View>
            <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: space.sm, textAlign: "center" }]}>
              {t(stats.longestStreak === 1 ? "profile.activityLineOne" : "profile.activityLine", {
                count: stats.questionsToday,
                streak: stats.longestStreak,
              })}
            </Text>
          </Card>

          <SectionLabel text={t("profile.masteryByContinent")} />
          <Card>
            <ContinentBarChart data={stats.continents} />
            {stats.strongest && stats.weakest && stats.strongest.region !== stats.weakest.region && (
              <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: space.sm }]}>
                {t("profile.strongestWeakest", {
                  strong: t(`continent.${stats.strongest.region}` as TranslationKey),
                  weak: t(`continent.${stats.weakest.region}` as TranslationKey),
                })}
              </Text>
            )}
          </Card>

          <SectionLabel text={t("profile.achievementsCount", { unlocked: unlocked.size, total: ACHIEVEMENTS.length })} />
          <Card style={{ marginBottom: space.sm, paddingVertical: space.sm }}>
            {selected ? (
              <>
                <Text style={[type.body, { color: colors.textPrimary, fontFamily: fontFamily.bodySemiBold }]}>{achievementTitle(selected, t.lang)}</Text>
                <Text style={[type.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>{achievementDescription(selected, t.lang)}</Text>
                <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: selectedUnlock ? colors.accentSecondary : colors.textMuted, marginTop: 6 }]}>
                  {(selectedUnlock
                    ? t("profile.unlockedOn", {
                        date: new Date(selectedUnlock.unlockedAt).toLocaleDateString(localeFor(t.lang), { month: "short", day: "numeric", year: "numeric" }),
                      })
                    : t("profile.lockedTier", { tier: t(`tier.${selected.tier}`) })
                  ).toUpperCase()}
                </Text>
              </>
            ) : (
              <Text style={[type.bodySmall, { color: colors.textMuted }]}>{t("profile.tapBadge")}</Text>
            )}
          </Card>
          <View
            onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
            style={{ flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP, marginBottom: space.lg }}
          >
            {cardWidth > 0 &&
              sortedAchievements.map((a) => (
                <AchievementCard
                  key={a.id}
                  achievement={a}
                  unlocked={unlocked.has(a.id)}
                  selected={a.id === selectedId}
                  width={cardWidth}
                  onPress={() => setSelectedId((cur) => (cur === a.id ? null : a.id))}
                />
              ))}
          </View>

          <SectionLabel text={t("passport.title", { count: stamps.length, total: EXPEDITIONS.length })} />
          <Card>
            <PassportStamps stamps={stamps} />
          </Card>

          <Pressable
            onPress={() => router.push("/settings")}
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surfaceRaised,
            }}
          >
            <Ionicons name="settings-outline" size={20} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { color: colors.textPrimary, fontFamily: fontFamily.bodySemiBold }]}>{t("settings.title")}</Text>
              <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 1 }]}>{t("settings.summary")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        </ScrollView>
      </SafeAreaView>
      <NameAvatarSheet
        visible={editing}
        title={t("profile.editTitle")}
        initialName={profileName}
        initialAvatar={profileAvatar}
        placeholder={t("profile.namePlaceholder")}
        saveLabel={t("friends.save")}
        onClose={() => setEditing(false)}
        onSave={(name, avatar) => {
          setProfile({ name, avatar });
          setEditing(false);
        }}
      />
    </GradientBackground>
  );
}

/** Your avatar, name and level, with XP toward the next level, and a way into Settings. */
function ProfileHeader({ totalXp, onEdit }: { totalXp: number; onEdit: () => void }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const router = useRouter();
  const name = useAppStore((s) => s.profileName);
  const avatar = useAppStore((s) => s.profileAvatar) || DEFAULT_AVATAR;
  const lvl = levelFor(totalXp);
  return (
    <View style={{ marginBottom: space.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={t("profile.editTitle")}
          style={{ width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceRaised, borderWidth: 2, borderColor: colors.accent }}
        >
          <Text style={{ fontSize: 34 }}>{avatar}</Text>
          <View style={{ position: "absolute", right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="pencil" size={12} color={colors.background} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Pressable onPress={onEdit} accessibilityRole="button" hitSlop={6}>
            <Text accessibilityRole="header" numberOfLines={1} style={[type.hero, { color: name ? colors.textPrimary : colors.textMuted, fontSize: 26, lineHeight: 30 }]}>
              {name || t("profile.addName")}
            </Text>
          </Pressable>
          <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.accent, marginTop: 4 }]}>
            {t("profile.level", { level: lvl.level }).toUpperCase()}
          </Text>
        </View>
        <Pressable onPress={() => router.push("/settings")} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("settings.title")} testID="open-settings">
          <Ionicons name="settings-outline" size={26} color={colors.textPrimary} />
        </Pressable>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t("profile.levelProgress", { xp: lvl.intoLevel, total: lvl.toNext, level: lvl.level + 1 })}
        accessibilityValue={{ min: 0, max: lvl.toNext, now: lvl.intoLevel }}
        style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, marginTop: space.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}
      >
        <View style={{ width: `${Math.round(lvl.progress * 100)}%`, height: "100%", backgroundColor: colors.accent }} />
      </View>
      <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 6 }]}>
        {t("profile.levelLine", { xp: totalXp, left: lvl.toNext - lvl.intoLevel, level: lvl.level + 1 })}
      </Text>
    </View>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  const { colors, space, radius } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: colors.surfaceRaised, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, marginBottom: space.lg },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function Stat({ icon, value, label }: { icon: React.ComponentProps<typeof Ionicons>["name"]; value: string; label: string }) {
  const { colors, type, space, radius } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flex: 1,
        backgroundColor: colors.surfaceRaised,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: space.sm,
        alignItems: "center",
      }}
    >
      <Ionicons name={icon} size={16} color={colors.accent} style={{ marginBottom: 2 }} />
      <Text style={[type.data, { color: colors.textPrimary, fontSize: 17 }]}>{value}</Text>
      <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginTop: 2, fontSize: 9 }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

function SectionLabel({ text }: { text: string }) {
  const { colors, type, space } = useTheme();
  return (
    <Text accessibilityRole="header" style={[type.section, { color: colors.textMuted, marginBottom: space.sm }]}>
      {text.toUpperCase()}
    </Text>
  );
}
