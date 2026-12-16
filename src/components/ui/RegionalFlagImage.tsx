import React, { memo } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { REGIONAL_FLAG_IMAGES } from "../../data/regionalFlagImages";

interface Props {
  id: string;
  /** The flag is drawn as large as fits in this box, keeping its own shape (flags aren't all 3:2). */
  maxWidth: number;
  maxHeight: number;
  /** Screen-reader label. Omit to hide it (in the quiz, where the flag is the question). */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/** A state, province or territory flag from the bundled images. */
export const RegionalFlagImage = memo(function RegionalFlagImage({ id, maxWidth, maxHeight, label, style }: Props) {
  const entry = REGIONAL_FLAG_IMAGES[id];
  if (!entry) return null;
  const width = Math.round(Math.min(maxWidth, maxHeight * entry.ratio));
  const height = Math.round(width / entry.ratio);
  const a11y = label
    ? { accessible: true, accessibilityRole: "image" as const, accessibilityLabel: label }
    : { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const };
  return (
    <View
      {...a11y}
      style={[
        {
          width,
          height,
          borderRadius: Math.max(2, Math.round(width * 0.04)),
          overflow: "hidden",
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: "rgba(0,0,0,0.25)",
          backgroundColor: "#fff",
        },
        style,
      ]}
    >
      <Image source={entry.image} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
    </View>
  );
});
