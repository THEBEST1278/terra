import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE } from "../../theme/tokens";
import { PrimaryButton } from "../ui/Primitives";
import { useT } from "../../i18n/useT";
import { CHALLENGE_LENGTH, CHALLENGE_MAX_POINTS, encodeChallenge, formatChallengeCode } from "../../quiz/challenge";
import { shareText, type ShareOutcome } from "../../utils/share";
import { shareableUrl } from "../../utils/links";
import { addFriend, friendsStore, recordMatch, type Friend } from "../../services/friends";
import { NameAvatarSheet } from "../profile/ProfileEditSheet";
import { useAppStore } from "../../store/useAppStore";

/** Result of a friend challenge: your score, the head-to-head verdict, and a code to send on. */
export function ChallengeResultCard({ seed, points, opponentScore }: { seed: number; points: number; opponentScore: number | null }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);
  const senderName = useAppStore((s) => s.profileName);
  const code = encodeChallenge({ seed, score: points });
  const verdict =
    opponentScore == null ? null : points > opponentScore ? t("challenge.youWin") : points < opponentScore ? t("challenge.youLose") : t("challenge.tie");

  const share = async () => {
    const message = t(senderName ? "challenge.shareTextFrom" : "challenge.shareText", {
      from: senderName,
      points,
      max: CHALLENGE_MAX_POINTS,
      count: CHALLENGE_LENGTH,
      code: formatChallengeCode(code),
      link: shareableUrl(`challenge/${code}`),
    });
    setOutcome(await shareText(message));
  };

  const status =
    outcome === "copied" ? t("challenge.copied") : outcome === "shared" ? t("challenge.shared") : outcome === "failed" ? t("challenge.shareFailed") : null;

  return (
    <View style={{ alignSelf: "stretch", alignItems: "center" }}>
      <View
        accessible
        accessibilityLabel={[t("challenge.youScored", { points, max: CHALLENGE_MAX_POINTS }), verdict].filter(Boolean).join(". ")}
        style={{
          alignSelf: "stretch",
          alignItems: "center",
          backgroundColor: colors.surfaceRaised,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.accent,
          paddingVertical: space.lg,
          paddingHorizontal: space.md,
        }}
      >
        {verdict && <Text style={[type.title, { color: colors.textPrimary, textAlign: "center" }]}>{verdict}</Text>}
        <Text style={[type.hero, { color: colors.textPrimary, marginTop: space.xs }]}>
          {points}/{CHALLENGE_MAX_POINTS}
        </Text>
        {opponentScore != null && (
          <Text style={[type.body, { color: colors.textMuted, marginTop: space.xs }]}>{t("challenge.versus", { mine: points, theirs: opponentScore })}</Text>
        )}
        <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginTop: space.md }]}>
          {t("challenge.codeLabel").toUpperCase()}
        </Text>
        <Text selectable style={[type.data, { color: colors.accent, fontSize: 22, letterSpacing: 2, marginTop: 2 }]}>
          {formatChallengeCode(code)}
        </Text>
      </View>
      <PrimaryButton
        label={opponentScore == null ? t("challenge.send") : t("challenge.sendBack")}
        onPress={share}
        style={{ marginTop: space.md, alignSelf: "stretch" }}
      />
      {status && (
        <Text accessibilityLiveRegion="polite" style={[type.bodySmall, { color: colors.textMuted, marginTop: space.sm }]}>
          {status}
        </Text>
      )}
      {opponentScore != null && <FriendRecordPicker code={encodeChallenge({ seed, score: opponentScore })} mine={points} theirs={opponentScore} />}
    </View>
  );
}

/** "Who challenged you?" Saves this result to your record against a friend (each challenge counts once). */
function FriendRecordPicker({ code, mine, theirs }: { code: string; mine: number; theirs: number }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [savedWith, setSavedWith] = useState<Friend | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    friendsStore.load().then(setFriends).catch(() => setFriends([]));
  }, []);

  const save = (list: Friend[], id: string) => {
    const next = recordMatch(list, id, mine, theirs, code);
    setFriends(next);
    setSavedWith(next.find((f) => f.id === id) ?? null);
    friendsStore.save(next).catch(() => {});
  };

  if (!friends) return null;
  if (savedWith) {
    return (
      <Text accessibilityLiveRegion="polite" style={[type.bodySmall, { color: colors.accentSecondary, marginTop: space.md, textAlign: "center" }]}>
        {t("friends.saved", { name: savedWith.name, record: t("friends.record", { wins: savedWith.wins, losses: savedWith.losses, ties: savedWith.ties }) })}
      </Text>
    );
  }
  return (
    <View style={{ alignSelf: "stretch", marginTop: space.lg }}>
      <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, textAlign: "center", marginBottom: space.sm }]}>
        {t("friends.whoChallenged").toUpperCase()}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space.sm }}>
        {friends.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => save(friends, f.id)}
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised }}
          >
            <Text>{f.avatar}</Text>
            <Text style={[type.bodySmall, { color: colors.textPrimary }]}>{f.name}</Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => setAdding(true)}
          accessibilityRole="button"
          style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.accent }}
        >
          <Ionicons name="person-add-outline" size={14} color={colors.accent} />
          <Text style={[type.bodySmall, { color: colors.accent }]}>{t("friends.addShort")}</Text>
        </Pressable>
      </View>
      <NameAvatarSheet
        visible={adding}
        title={t("friends.add")}
        placeholder={t("friends.namePlaceholder")}
        saveLabel={t("friends.save")}
        onClose={() => setAdding(false)}
        onSave={(name, avatar) => {
          const { friends: next, friend } = addFriend(friends, name, avatar);
          setAdding(false);
          if (friend) save(next, friend.id);
        }}
      />
    </View>
  );
}
