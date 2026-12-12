import React from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeProvider";
import { useT } from "../../i18n/useT";

/** A bottom sheet: a title, a close button and whatever goes inside. Tap outside to close. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.45)" }} onPress={onClose} accessibilityLabel={t("common.close")} />
        <View
          style={{
            maxHeight: "85%",
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            paddingBottom: insets.bottom + space.md,
          }}
        >
          <View style={{ alignItems: "center", paddingTop: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.sm }}>
            <Text accessibilityRole="header" style={[type.title, { color: colors.textPrimary, fontSize: 20, flex: 1 }]}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("common.close")}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.sm }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A list of choices with a check mark on the current one. */
export function OptionList<K extends string | number | null>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; detail?: string; disabled?: boolean; leading?: React.ReactNode }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { colors, type, space, radius } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, overflow: "hidden" }}>
      {options.map((opt, i) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={String(opt.key)}
            disabled={opt.disabled}
            onPress={() => onChange(opt.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled: opt.disabled }}
            accessibilityLabel={opt.detail ? `${opt.label}, ${opt.detail}` : opt.label}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              paddingVertical: 14,
              paddingHorizontal: space.md,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
              opacity: opt.disabled ? 0.5 : 1,
            }}
          >
            {opt.leading}
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { color: colors.textPrimary }]}>{opt.label}</Text>
              {opt.detail ? <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 1 }]}>{opt.detail}</Text> : null}
            </View>
            {active && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
        );
      })}
    </View>
  );
}
