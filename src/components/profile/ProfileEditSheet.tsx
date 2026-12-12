import React, { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE } from "../../theme/tokens";
import { useT } from "../../i18n/useT";
import { Sheet } from "../ui/Sheet";
import { PrimaryButton } from "../ui/Primitives";
import { AVATARS, DEFAULT_AVATAR } from "./avatars";
import { cleanName, MAX_NAME_LENGTH } from "../../services/friends";

/** Edit a name and pick an avatar: used for your own profile and for adding a friend. */
export function NameAvatarSheet({
  visible,
  title,
  initialName = "",
  initialAvatar = DEFAULT_AVATAR,
  placeholder,
  saveLabel,
  onSave,
  onClose,
}: {
  visible: boolean;
  title: string;
  initialName?: string;
  initialAvatar?: string;
  placeholder: string;
  saveLabel: string;
  onSave: (name: string, avatar: string) => void;
  onClose: () => void;
}) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar || DEFAULT_AVATAR);
  useEffect(() => {
    if (visible) {
      setName(initialName);
      setAvatar(initialAvatar || DEFAULT_AVATAR);
    }
  }, [visible, initialName, initialAvatar]);
  const valid = cleanName(name).length > 0;

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <View style={{ alignItems: "center", marginBottom: space.md }}>
        <Text style={{ fontSize: 52 }} accessible={false}>
          {avatar}
        </Text>
      </View>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        maxLength={MAX_NAME_LENGTH}
        autoCapitalize="words"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        testID="name-input"
        style={[
          type.body,
          { color: colors.textPrimary, paddingVertical: space.sm + 2, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.surfaceRaised },
        ]}
      />
      <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, marginTop: space.md, marginBottom: space.sm }]}>
        {t("profile.avatar").toUpperCase()}
      </Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
        {AVATARS.map((a) => (
          <Pressable
            key={a}
            onPress={() => setAvatar(a)}
            accessibilityRole="radio"
            accessibilityState={{ checked: a === avatar }}
            accessibilityLabel={a}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: a === avatar ? colors.accent + "33" : colors.surfaceRaised,
              borderWidth: a === avatar ? 2 : 1,
              borderColor: a === avatar ? colors.accent : colors.border,
            }}
          >
            <Text style={{ fontSize: 22 }}>{a}</Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton
        label={saveLabel}
        onPress={() => valid && onSave(cleanName(name), avatar)}
        style={{ marginTop: space.lg, opacity: valid ? 1 : 0.5 }}
      />
    </Sheet>
  );
}
