import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "../../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE, fontFamily } from "../../theme/tokens";
import { useT } from "../../i18n/useT";
import { localeFor } from "../../i18n/core";
import { Sheet } from "../ui/Sheet";
import { PrimaryButton } from "../ui/Primitives";
import { NameAvatarSheet } from "./ProfileEditSheet";
import { addFriend, removeFriend, sortFriends, type Friend } from "../../services/friends";

/**
 * Friends you trade challenge codes with, and your record against each.
 * Everything stays on this device: a friend is just a name you save.
 */
export function FriendsCard({ friends, onChange }: { friends: Friend[]; onChange: (friends: Friend[]) => void }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const open = friends.find((f) => f.id === openId) ?? null;
  const record = (f: Friend) => t("friends.record", { wins: f.wins, losses: f.losses, ties: f.ties });

  return (
    <View
      style={{ backgroundColor: colors.surfaceRaised, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, marginBottom: space.lg }}
    >
      {friends.length === 0 ? (
        <Text style={[type.bodySmall, { color: colors.textMuted, marginBottom: space.md }]}>{t("friends.empty")}</Text>
      ) : (
        <View style={{ marginBottom: space.md }}>
          {sortFriends(friends).map((f, i) => (
            <Pressable
              key={f.id}
              onPress={() => {
                setConfirmRemove(false);
                setOpenId(f.id);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${f.name}. ${record(f)}`}
              style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}
            >
              <Text style={{ fontSize: 26 }} accessible={false}>
                {f.avatar}
              </Text>
              <Text style={[type.body, { color: colors.textPrimary, fontFamily: fontFamily.bodySemiBold, flex: 1 }]} numberOfLines={1}>
                {f.name}
              </Text>
              <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.data, { color: f.wins >= f.losses ? colors.accentSecondary : colors.ember, fontSize: 14 }]}>
                {f.wins}–{f.losses}
                {f.ties > 0 ? `–${f.ties}` : ""}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <PrimaryButton label={t("challenge.cardAction")} onPress={() => router.push("/challenge/new")} style={{ flex: 1 }} />
        <Pressable
          onPress={() => setAdding(true)}
          accessibilityRole="button"
          accessibilityLabel={t("friends.add")}
          style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accent }}
        >
          <Ionicons name="person-add-outline" size={16} color={colors.accent} />
          <Text style={[type.bodySmall, { color: colors.accent, fontFamily: fontFamily.bodySemiBold }]}>{t("friends.addShort")}</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => router.push("/challenge/enter")} accessibilityRole="button" style={{ alignSelf: "center", marginTop: space.sm, padding: space.xs }}>
        <Text style={[type.bodySmall, { color: colors.textMuted }]}>{t("challenge.enterCode")}</Text>
      </Pressable>

      <NameAvatarSheet
        visible={adding}
        title={t("friends.add")}
        placeholder={t("friends.namePlaceholder")}
        saveLabel={t("friends.save")}
        onClose={() => setAdding(false)}
        onSave={(name, avatar) => {
          onChange(addFriend(friends, name, avatar).friends);
          setAdding(false);
        }}
      />

      <Sheet visible={open != null} title={open ? `${open.avatar}  ${open.name}` : ""} onClose={() => setOpenId(null)}>
        {open && (
          <>
            <View style={{ flexDirection: "row", gap: space.sm, marginBottom: space.md }}>
              {[
                { label: t("friends.wins"), value: open.wins, color: colors.accentSecondary },
                { label: t("friends.losses"), value: open.losses, color: colors.ember },
                { label: t("friends.ties"), value: open.ties, color: colors.textSecondary },
              ].map((s) => (
                <View key={s.label} style={{ flex: 1, alignItems: "center", paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border }}>
                  <Text style={[type.data, { color: s.color, fontSize: 22 }]}>{s.value}</Text>
                  <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, fontSize: 9 }]}>
                    {s.label.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[type.bodySmall, { color: colors.textMuted, marginBottom: space.md }]}>
              {open.lastPlayedAt
                ? t("friends.lastPlayed", { date: new Date(open.lastPlayedAt).toLocaleDateString(localeFor(t.lang), { month: "short", day: "numeric", year: "numeric" }) })
                : t("friends.notPlayed")}
            </Text>
            <PrimaryButton
              label={t("friends.challenge", { name: open.name })}
              onPress={() => {
                setOpenId(null);
                router.push("/challenge/new");
              }}
            />
            <Pressable
              onPress={() => {
                if (!confirmRemove) return setConfirmRemove(true);
                onChange(removeFriend(friends, open.id));
                setOpenId(null);
              }}
              accessibilityRole="button"
              style={{ alignSelf: "center", marginTop: space.md, padding: space.xs }}
            >
              <Text style={[type.bodySmall, { color: colors.ember }]}>{confirmRemove ? t("friends.removeConfirm") : t("friends.remove")}</Text>
            </Pressable>
          </>
        )}
      </Sheet>
    </View>
  );
}
