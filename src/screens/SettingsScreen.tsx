import React, { useCallback, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import Constants from "expo-constants";
import { SafeAreaView } from "react-native-safe-area-context";
import { GradientBackground } from "../components/ui/Primitives";
import { OptionList, Sheet } from "../components/ui/Sheet";
import { NameAvatarSheet } from "../components/profile/ProfileEditSheet";
import { DEFAULT_AVATAR } from "../components/profile/avatars";
import { GlobeStylePicker } from "../components/gamification/Passport";
import { useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE, fontFamily } from "../theme/tokens";
import { useSafeBack } from "../hooks/useSafeBack";
import { useT } from "../i18n/useT";
import { LANGUAGES, localeFor, type TranslationKey } from "../i18n/core";
import { useAppStore, type LanguageMode } from "../store/useAppStore";
import { loadStamps } from "../gamification/passport";
import { ensureReminderPermission, openNotificationSettings, remindersSupported, rescheduleReminders } from "../services/reminders";
import { PRIVACY_POLICY_URL } from "../utils/links";

type Icon = React.ComponentProps<typeof Ionicons>["name"];
type SheetKind = "profile" | "reminder" | "language" | "appearance" | "globe" | "credits" | null;

/** Reminder times offered (local hour); null = off. */
const REMINDER_HOURS = [null, 8, 12, 18, 20] as const;
const THEME_LABEL: Record<ThemeMode, TranslationKey> = { system: "profile.themeSystem", light: "profile.themeLight", dark: "profile.themeDark" };

function formatHour(hour: number, locale: string): string {
  return new Date(2000, 0, 1, hour).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

/** All settings in one tidy list: tap a row to change it. */
export default function SettingsScreen() {
  const { colors, type, space, mode, setMode } = useTheme();
  const t = useT();
  const goBack = useSafeBack();
  const [open, setOpen] = useState<SheetKind>(null);
  const [stampCount, setStampCount] = useState(0);
  const [denied, setDenied] = useState(false);

  const profileName = useAppStore((s) => s.profileName);
  const profileAvatar = useAppStore((s) => s.profileAvatar) || DEFAULT_AVATAR;
  const setProfile = useAppStore((s) => s.setProfile);
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
  const reminderHour = useAppStore((s) => s.reminderHour);
  const setReminderHour = useAppStore((s) => s.setReminderHour);
  const globeTheme = useAppStore((s) => s.globeTheme);

  useFocusEffect(
    useCallback(() => {
      loadStamps()
        .then((s) => setStampCount(s.length))
        .catch(() => {});
    }, [])
  );

  const languageLabel = languageMode === "system" ? t("settings.languageSystem") : LANGUAGES.find((l) => l.code === languageMode)?.name ?? "";
  const reminderLabel = !remindersSupported ? t("settings.notOnWeb") : reminderHour == null ? t("settings.remindersOff") : formatHour(reminderHour, localeFor(t.lang));
  const version = Constants.expoConfig?.version ?? "1.0.0";

  const chooseReminder = async (next: number | null) => {
    if (next != null && !(await ensureReminderPermission())) {
      setDenied(true);
      return;
    }
    setDenied(false);
    setReminderHour(next);
    rescheduleReminders(next).catch(() => {});
    setOpen(null);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("common.back")}>
            <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
          </Pressable>
          <Text accessibilityRole="header" style={[type.title, { color: colors.textPrimary }]}>
            {t("settings.title")}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}>
          <Section title={t("settings.sectionProfile")}>
            <Row
              leading={<Text style={{ fontSize: 22 }}>{profileAvatar}</Text>}
              label={t("settings.nameAvatar")}
              value={profileName || t("profile.addName")}
              onPress={() => setOpen("profile")}
            />
          </Section>

          <Section title={t("settings.sectionPlay")}>
            <Row icon="notifications-outline" label={t("settings.reminders")} value={reminderLabel} disabled={!remindersSupported} onPress={() => setOpen("reminder")} />
          </Section>

          <Section title={t("settings.sectionLook")}>
            <Row icon="language-outline" label={t("settings.language")} value={languageLabel} onPress={() => setOpen("language")} />
            <Row icon="contrast-outline" label={t("profile.appearance")} value={t(THEME_LABEL[mode])} onPress={() => setOpen("appearance")} />
            <Row icon="globe-outline" label={t("globeStyle.title")} value={t(`globeStyle.${globeTheme}` as TranslationKey)} onPress={() => setOpen("globe")} />
          </Section>

          <Section title={t("settings.sectionAbout")}>
            <Row icon="shield-checkmark-outline" label={t("profile.privacy")} external onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})} />
            <Row icon="library-outline" label={t("settings.credits")} onPress={() => setOpen("credits")} />
            <Row icon="information-circle-outline" label={t("settings.version")} value={version} />
          </Section>

          <Text style={[type.bodySmall, { color: colors.textMuted, textAlign: "center", marginTop: space.sm }]}>{t("settings.freeNote")}</Text>
        </ScrollView>
      </SafeAreaView>

      <NameAvatarSheet
        visible={open === "profile"}
        title={t("profile.editTitle")}
        initialName={profileName}
        initialAvatar={profileAvatar}
        placeholder={t("profile.namePlaceholder")}
        saveLabel={t("friends.save")}
        onClose={() => setOpen(null)}
        onSave={(name, avatar) => {
          setProfile({ name, avatar });
          setOpen(null);
        }}
      />

      <Sheet visible={open === "reminder"} title={t("settings.reminders")} onClose={() => setOpen(null)}>
        <Text style={[type.bodySmall, { color: colors.textMuted, marginBottom: space.md }]}>{t("settings.remindersHint")}</Text>
        <OptionList<number | null>
          options={REMINDER_HOURS.map((h) => ({ key: h, label: h == null ? t("settings.remindersOff") : formatHour(h, localeFor(t.lang)) }))}
          value={reminderHour}
          onChange={(h) => void chooseReminder(h)}
        />
        {denied && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm, marginTop: space.md }}>
            <Text style={[type.bodySmall, { color: colors.ember }]}>{t("settings.remindersDenied")}</Text>
            <Pressable onPress={openNotificationSettings} accessibilityRole="button" hitSlop={8}>
              <Text style={[type.bodySmall, { color: colors.accent, fontFamily: fontFamily.bodySemiBold }]}>{t("settings.openSettings")}</Text>
            </Pressable>
          </View>
        )}
      </Sheet>

      <Sheet visible={open === "language"} title={t("settings.language")} onClose={() => setOpen(null)}>
        <OptionList<LanguageMode>
          options={[{ key: "system", label: t("settings.languageSystem") }, ...LANGUAGES.map((l) => ({ key: l.code as LanguageMode, label: l.name }))]}
          value={languageMode}
          onChange={(next) => {
            setLanguageMode(next);
            // Scheduled reminders carry their text, so rewrite them in the new language.
            rescheduleReminders(useAppStore.getState().reminderHour).catch(() => {});
          }}
        />
        {t.lang !== "en" && <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: space.md }]}>{t("settings.storiesInEnglish")}</Text>}
      </Sheet>

      <Sheet visible={open === "appearance"} title={t("profile.appearance")} onClose={() => setOpen(null)}>
        <OptionList<ThemeMode>
          options={(["system", "light", "dark"] as const).map((m) => ({ key: m, label: t(THEME_LABEL[m]) }))}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setOpen(null);
          }}
        />
      </Sheet>

      <Sheet visible={open === "globe"} title={t("globeStyle.title")} onClose={() => setOpen(null)}>
        <GlobeStylePicker stampCount={stampCount} />
      </Sheet>

      <Sheet visible={open === "credits"} title={t("settings.credits")} onClose={() => setOpen(null)}>
        <Text style={[type.body, { color: colors.textSecondary }]}>{t("settings.creditsBody")}</Text>
      </Sheet>
    </GradientBackground>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors, type, space, radius } = useTheme();
  const rows = React.Children.toArray(children);
  return (
    <View style={{ marginBottom: space.lg }}>
      <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} accessibilityRole="header" style={[type.section, { color: colors.textMuted, marginBottom: space.sm, marginLeft: 4 }]}>
        {title.toUpperCase()}
      </Text>
      <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, overflow: "hidden" }}>
        {rows.map((row, i) => (
          <View key={i} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

/** One setting: icon, name, current value, and a chevron (or an outward arrow for links). */
function Row({
  icon,
  leading,
  label,
  value,
  onPress,
  external,
  disabled,
}: {
  icon?: Icon;
  leading?: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
  external?: boolean;
  disabled?: boolean;
}) {
  const { colors, type, space } = useTheme();
  const tappable = Boolean(onPress) && !disabled;
  return (
    <Pressable
      onPress={tappable ? onPress : undefined}
      disabled={!tappable}
      accessibilityRole={external ? "link" : tappable ? "button" : "text"}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        paddingVertical: 14,
        paddingHorizontal: space.md,
        backgroundColor: pressed ? colors.border : "transparent",
      })}
    >
      <View style={{ width: 28, alignItems: "center" }}>{leading ?? (icon ? <Ionicons name={icon} size={20} color={colors.accent} /> : null)}</View>
      <Text style={[type.body, { color: colors.textPrimary, flex: 1 }]}>{label}</Text>
      {value ? (
        <Text numberOfLines={1} style={[type.body, { color: colors.textMuted, maxWidth: "45%" }]}>
          {value}
        </Text>
      ) : null}
      {tappable && <Ionicons name={external ? "open-outline" : "chevron-forward"} size={16} color={colors.textMuted} />}
    </Pressable>
  );
}
