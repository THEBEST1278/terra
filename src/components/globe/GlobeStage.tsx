import React, { useState, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Globe, type GlobeProps } from "./Globe";
import { useTheme } from "../../theme/ThemeProvider";

type StageGlobeProps = Omit<GlobeProps, "size" | "width" | "height" | "immersive" | "centerY">;

interface Props {
  globe: StageGlobeProps;
  /** Floats over the top of the globe (header, prompt). */
  top?: ReactNode;
  /** Floats over the bottom (hints, results, buttons). */
  bottom?: ReactNode;
  /** Which safe-area edges to pad (a tab screen has no bottom inset to keep clear). */
  edges?: ("top" | "bottom")[];
}

/**
 * The globe as the whole screen: it hangs in space behind everything, zooms
 * out past the screen's edges, and the game's cards float on top. The globe
 * keeps itself centered in the open space between the top and bottom cards,
 * gliding when they change size.
 */
export function GlobeStage({ globe, top, bottom, edges = ["top", "bottom"] }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [topH, setTopH] = useState(0);
  const [bottomH, setBottomH] = useState(0);

  const padTop = edges.includes("top") ? insets.top : 0;
  const padBottom = edges.includes("bottom") ? insets.bottom : 0;
  // Sized from the screen alone, so it never shrinks or grows as cards come and go.
  const size = Math.min(area.width * 0.88, (area.height - padTop - padBottom) * 0.5, 560);
  // Centered in the open space, but never pushed so far that it leaves the screen.
  const open = area.height - topH - bottomH;
  const centerY = Math.max(size * 0.3, Math.min(area.height - size * 0.3, topH + open / 2));

  const layer: ViewStyle = { position: "absolute", left: 0, right: 0 };
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.backgroundDeep, overflow: "hidden" }}
      onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {area.height > 0 && (
        <View style={[layer, { top: 0, bottom: 0 }]}>
          <Globe {...globe} immersive size={size} width={area.width} height={area.height} centerY={centerY} />
        </View>
      )}
      {/* A soft shade behind the status bar and top controls, so they stay readable over a bright map. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${colors.backgroundDeep}D9`, `${colors.backgroundDeep}00`]}
        style={[layer, { top: 0, height: padTop + 96 }]}
      />
      <View
        pointerEvents="box-none"
        style={[layer, { top: 0, paddingTop: padTop }]}
        onLayout={(e) => setTopH(e.nativeEvent.layout.height)}
      >
        {top}
      </View>
      <View
        pointerEvents="box-none"
        style={[layer, { bottom: 0, paddingBottom: padBottom }]}
        onLayout={(e) => setBottomH(e.nativeEvent.layout.height)}
      >
        {bottom}
      </View>
    </View>
  );
}

/** A card floating over the globe: nearly opaque, so text stays readable over any map. */
export function StageCard({ children, style, accent }: { children: ReactNode; style?: ViewStyle; accent?: string }) {
  const { colors, space, radius } = useTheme();
  return (
    <View
      style={[
        {
          marginHorizontal: space.lg,
          padding: space.md,
          borderRadius: radius.md,
          backgroundColor: `${colors.surface}F2`,
          borderWidth: 1,
          borderColor: colors.border,
          shadowColor: "#000",
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        },
        accent ? { borderLeftWidth: 3, borderLeftColor: accent } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Background for small floating controls (pills, round buttons). */
export function useStageChrome(): ViewStyle {
  const { colors } = useTheme();
  return { backgroundColor: `${colors.surface}E6`, borderWidth: 1, borderColor: colors.border };
}
