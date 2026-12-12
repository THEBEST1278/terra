import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { View } from "react-native";
import {
  BlendMode,
  Canvas,
  ClipOp,
  createPicture,
  PaintStyle,
  Picture,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
  useFont,
  type SkCanvas,
  type SkFont,
  type SkPath,
  type SkPathBuilder,
} from "@shopify/react-native-skia";
import { Manrope_700Bold } from "@expo-google-fonts/manrope";
import { cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue, withDecay, withTiming } from "react-native-reanimated";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { COUNTRIES } from "../../data/countries";
import { useTheme } from "../../theme/ThemeProvider";
import { useT } from "../../i18n/useT";
import { useAppStore } from "../../store/useAppStore";
import { GLOBE_THEME_BY_ID } from "../../theme/globeThemes";
import { tapFeedback } from "../../utils/haptics";
import {
  BORDERS,
  FEATURE_IDS,
  GRATICULE,
  hexToArgb,
  hitTest,
  LABEL_ORDER,
  LABEL_SIZE,
  LABEL_XYZ,
  MARKER_IDS,
  MARKER_XYZ,
  MAX_RING_LENGTH,
  nearestAngle,
  RING_CAPS,
  rotationToCenter,
  screenToSphere,
  solveAnchorRotation,
} from "./globeData";
import { DENSITY_BREAKS, POPULATION_BREAKS, type GlobeHighlight, type GlobeProps } from "./globeTypes";

const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));
const MIN_ZOOM = 0.7;
/** Deep enough that Luxembourg or Slovenia fills a fingertip. */
const MAX_ZOOM = 12;
const INITIAL_ROTATION = { lambda: -20, phi: -12 };
const FLY_MS = 650;
/** Friction for the spin that continues after a flick (closer to 1 = longer glide). */
const FLICK_DECELERATION = 0.994;
/** Soft fade at the viewport's edges, so a zoomed-in globe never ends in a hard box. */
const EDGE_FADE = 28;
/** Points slightly behind the limb still count as visible so outlines reach the edge without popping. */
const HORIZON = -0.03;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
/** Country names: font size, how much of a country's width a name may take, and a cap per frame. */
const LABEL_FONT_SIZE = 11;
const LABEL_FIT = 0.95;
const MAX_LABELS = 80;
/** Microstates (no outline) get their name once zoomed in this far. */
const MICROSTATE_LABEL_ZOOM = 5;

/** Everything a frame needs besides the rotation, as plain numbers/arrays (cheap to hand to the UI thread). */
interface FrameStyle {
  width: number;
  height: number;
  radius: number;
  ocean: [number, number, number];
  accent: number;
  background: number;
  outlineAlpha: number;
  /** Fill for land without a data/highlight color (0 alpha = none, the classic look). */
  landColor: number;
  landAlpha: number;
  /** Border line width; raised-land color (0 = flat); atmosphere glow color (0 = none). */
  borderWidth: number;
  extrudeColor: number;
  glowColor: number;
  rimColor: number;
  groupColors: number[];
  groupAlphas: number[];
  /** Per feature (FEATURE_IDS order): index into groupColors, or -1 for no fill. */
  featureGroup: number[];
  /** Per microstate marker (MARKER_IDS order): ARGB of a highlight to draw, or 0 for none. */
  markerHalo: number[];
  /** Country names (COUNTRIES order) and their widths in px; empty when names are off or the font hasn't loaded. */
  labelFont: SkFont | null;
  labelText: string[];
  labelWidth: number[];
  labelColor: number;
  labelHalo: number;
  /** Wrong-guess dots as flat unit vectors, and the hint arrow as [from xyz, toward xyz] (empty when none). */
  guessXYZ: number[];
  arrowXYZ: number[];
  guessColor: number;
  arrowColor: number;
}

/** Relative luminance (0 = black, 1 = white) of a "#RRGGBB" color. */
function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

function lonLatToXYZ([lon, lat]: [number, number]): [number, number, number] {
  const λ = lon * DEG2RAD;
  const φ = lat * DEG2RAD;
  return [Math.cos(φ) * Math.cos(λ), Math.sin(φ), Math.cos(φ) * Math.sin(λ)];
}

/** Rotates a unit vector into view: [screen x, screen y, depth (> 0 = facing us)]. */
function toScreen(x: number, y: number, z: number, t: number[], R: number, cx: number, cy: number): [number, number, number] {
  "worklet";
  const [cosL, sinL, cosP, sinP] = t;
  const x1 = x * cosL - z * sinL;
  const z1 = x * sinL + z * cosL;
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  return [cx - x1 * R, cy - y2 * R, z2];
}

/**
 * Projects a closed ring onto the visible hemisphere, writing screen x, y
 * pairs into `out` (one reusable buffer per frame, so no per-point garbage).
 * Hidden points are pushed out to the horizon along their own direction, so a
 * country that straddles the edge is clipped at the limb instead of being
 * mirrored across the face. Returns false when the whole ring is on the far side.
 */
function projectRing(start: number, length: number, t: number[], R: number, cx: number, cy: number, out: Float32Array): boolean {
  "worklet";
  const xyz = BORDERS.xyz;
  const [cosL, sinL, cosP, sinP] = t;
  let anyVisible = false;
  for (let k = 0; k < length; k++) {
    const i = (start + k) * 3;
    const x = xyz[i];
    const y = xyz[i + 1];
    const z = xyz[i + 2];
    const x1 = x * cosL - z * sinL;
    const z1 = x * sinL + z * cosL;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    let px = -x1; // screen x points east; see project() in utils/geo.ts
    let py = -y2;
    if (z2 > HORIZON) {
      anyVisible = true;
    } else {
      const r = Math.sqrt(px * px + py * py);
      if (r > 1e-9) {
        px /= r;
        py /= r;
      }
    }
    out[k * 2] = cx + px * R;
    out[k * 2 + 1] = cy + py * R;
  }
  return anyVisible;
}

/** Appends a projected ring (from projectRing's buffer) as a closed contour. */
function addRing(builder: SkPathBuilder, pts: Float32Array, length: number) {
  "worklet";
  builder.moveTo(pts[0], pts[1]);
  for (let k = 1; k < length; k++) builder.lineTo(pts[k * 2], pts[k * 2 + 1]);
  builder.close();
}

/** Adds an open polyline (graticule), skipping hidden stretches so nothing is drawn across the globe. */
function addOpenLine(builder: SkPathBuilder, start: number, length: number, t: number[], R: number, cx: number, cy: number) {
  "worklet";
  const xyz = GRATICULE.xyz;
  const [cosL, sinL, cosP, sinP] = t;
  let drawing = false;
  for (let k = 0; k < length; k++) {
    const i = (start + k) * 3;
    const x = xyz[i];
    const y = xyz[i + 1];
    const z = xyz[i + 2];
    const x1 = x * cosL - z * sinL;
    const z1 = x * sinL + z * cosL;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    if (z2 > HORIZON) {
      if (drawing) builder.lineTo(cx - x1 * R, cy - y2 * R);
      else builder.moveTo(cx - x1 * R, cy - y2 * R);
      drawing = true;
    } else {
      drawing = false;
    }
  }
}

/** Fades content toward the two edges along one axis (DstIn keeps the destination where the gradient is opaque). */
function fadeEdges(canvas: SkCanvas, width: number, height: number, vertical: boolean) {
  "worklet";
  const length = vertical ? height : width;
  const f = Math.min(0.45, EDGE_FADE / length);
  const paint = Skia.Paint();
  paint.setBlendMode(BlendMode.DstIn);
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: 0 },
      vertical ? { x: 0, y: height } : { x: width, y: 0 },
      [Skia.Color(0x00000000), Skia.Color(0xff000000), Skia.Color(0xff000000), Skia.Color(0x00000000)],
      [0, f, 1 - f, 1],
      TileMode.Clamp
    )
  );
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paint);
}

/** Draws one frame of the globe. Runs on the UI thread (a worklet), so dragging never re-renders React. */
function drawGlobe(canvas: SkCanvas, lambdaDeg: number, phiDeg: number, zoom: number, s: FrameStyle) {
  "worklet";
  const R = s.radius * zoom;
  const cx = s.width / 2;
  const cy = s.height / 2;
  const lam = lambdaDeg * DEG2RAD;
  const ph = phiDeg * DEG2RAD;
  const cosL = Math.cos(lam);
  const sinL = Math.sin(lam);
  const cosP = Math.cos(ph);
  const sinP = Math.sin(ph);
  const t = [cosL, sinL, cosP, sinP];
  // Direction toward the viewer in unrotated coordinates, for back-face culling.
  const vx = cosP * sinL;
  const vy = sinP;
  const vz = cosP * cosL;

  const fadeVertical = cy - R < EDGE_FADE || cy + R > s.height - EDGE_FADE;
  const fadeHorizontal = cx - R < EDGE_FADE || cx + R > s.width - EDGE_FADE;
  if (fadeVertical || fadeHorizontal) canvas.saveLayer();

  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  fill.setStyle(PaintStyle.Fill);
  const stroke = Skia.Paint();
  stroke.setAntiAlias(true);
  stroke.setStyle(PaintStyle.Stroke);
  stroke.setStrokeJoin(StrokeJoin.Round);

  // Atmosphere: a soft halo just outside the globe (some styles only).
  if (s.glowColor !== 0) {
    const glowR = R * 1.09;
    fill.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: cx, y: cy },
        glowR,
        [Skia.Color(s.glowColor), Skia.Color(s.glowColor), Skia.Color(s.glowColor & 0x00ffffff)],
        [0, R / glowR, 1],
        TileMode.Clamp
      )
    );
    fill.setAlphaf(0.6);
    canvas.drawCircle(cx, cy, glowR, fill);
    fill.setAlphaf(1);
    fill.setShader(null);
  }

  // Ocean: a radial gradient lit from the upper left, like an engraved brass globe.
  fill.setShader(
    Skia.Shader.MakeRadialGradient(
      { x: cx - 0.36 * R, y: cy - 0.44 * R },
      1.6 * R,
      [Skia.Color(s.ocean[0]), Skia.Color(s.ocean[1]), Skia.Color(s.ocean[2])],
      [0, 0.55, 1],
      TileMode.Clamp
    )
  );
  canvas.drawCircle(cx, cy, R, fill);
  fill.setShader(null);

  stroke.setColor(Skia.Color(s.accent));
  stroke.setAlphaf(0.5);
  stroke.setStrokeWidth(1.25);
  canvas.drawCircle(cx, cy, R, stroke);

  // Graticule.
  const grat = Skia.PathBuilder.Make();
  for (let r = 0; r < GRATICULE.ringStart.length; r++) {
    addOpenLine(grat, GRATICULE.ringStart[r], GRATICULE.ringLength[r], t, R, cx, cy);
  }
  stroke.setAlphaf(0.08);
  stroke.setStrokeWidth(0.5);
  canvas.drawPath(grat.detach(), stroke);

  // Countries. Each ring is projected once into a reusable buffer and added
  // to exactly one path: its fill group's, or the unfilled one. Every path is
  // then filled (if it has a color) and stroked for the borders, so the
  // outlines don't need a second copy of the geometry.
  const groupCount = s.groupColors.length;
  const builders: SkPathBuilder[] = [];
  for (let g = 0; g <= groupCount; g++) builders.push(Skia.PathBuilder.Make());
  const pts = new Float32Array(MAX_RING_LENGTH * 2);
  for (let r = 0; r < BORDERS.ringStart.length; r++) {
    const ccx = RING_CAPS[r * 4];
    const ccy = RING_CAPS[r * 4 + 1];
    const ccz = RING_CAPS[r * 4 + 2];
    const angle = RING_CAPS[r * 4 + 3];
    if (angle < Math.PI / 2) {
      const facing = ccx * vx + ccy * vy + ccz * vz;
      const capSin = Math.sin(angle);
      // Entirely behind the globe: skip without projecting anything.
      if (facing < -capSin - 0.05) continue;
      // Entirely in front: skip if its bounding circle is off-screen (matters when zoomed in).
      if (facing > capSin + 0.05) {
        const x1 = ccx * cosL - ccz * sinL;
        const z1 = ccx * sinL + ccz * cosL;
        const y2 = ccy * cosP - z1 * sinP;
        const sx = cx - x1 * R;
        const sy = cy - y2 * R;
        const reach = 2 * Math.sin(angle / 2) * R + 2;
        if (sx + reach < 0 || sx - reach > s.width || sy + reach < 0 || sy - reach > s.height) continue;
      }
    }
    const length = BORDERS.ringLength[r];
    if (!projectRing(BORDERS.ringStart[r], length, t, R, cx, cy, pts)) continue;
    const g = s.featureGroup[BORDERS.ringFeature[r]];
    addRing(builders[g >= 0 ? g : groupCount], pts, length);
  }
  const paths: SkPath[] = builders.map((b) => b.detach());
  // Raised land: a darker copy of every country just below it, kept inside the globe.
  if (s.extrudeColor !== 0) {
    const clip = Skia.PathBuilder.Make();
    clip.addCircle(cx, cy, R);
    canvas.save();
    canvas.clipPath(clip.detach(), ClipOp.Intersect, true);
    canvas.translate(0, 2.5 + Math.min(5, zoom * 1.2));
    fill.setColor(Skia.Color(s.extrudeColor));
    fill.setAlphaf(1);
    for (let g = 0; g <= groupCount; g++) canvas.drawPath(paths[g], fill);
    canvas.restore();
  }
  for (let g = 0; g < groupCount; g++) {
    fill.setColor(Skia.Color(s.groupColors[g]));
    fill.setAlphaf(s.groupAlphas[g]);
    canvas.drawPath(paths[g], fill);
  }
  if (s.landAlpha > 0) {
    fill.setColor(Skia.Color(s.landColor));
    fill.setAlphaf(s.landAlpha);
    canvas.drawPath(paths[groupCount], fill);
  }
  stroke.setColor(Skia.Color(s.accent));
  if (s.rimColor !== 0) {
    stroke.setColor(Skia.Color(s.rimColor));
    stroke.setAlphaf(0.75);
    stroke.setStrokeWidth(s.borderWidth + 2.2);
    for (let g = 0; g <= groupCount; g++) canvas.drawPath(paths[g], stroke);
    stroke.setColor(Skia.Color(s.accent));
  }
  stroke.setAlphaf(s.outlineAlpha);
  stroke.setStrokeWidth(s.borderWidth);
  for (let g = 0; g <= groupCount; g++) canvas.drawPath(paths[g], stroke);

  // Microstates (no outline at this scale): a small ring in the border color,
  // filled when a game highlights them.
  const ringR = 3 + Math.min(2, Math.max(0, zoom - 1) * 0.3);
  const rings = Skia.PathBuilder.Make();
  for (let m = 0; m < MARKER_IDS.length; m++) {
    const i = m * 3;
    const x1 = MARKER_XYZ[i] * cosL - MARKER_XYZ[i + 2] * sinL;
    const z1 = MARKER_XYZ[i] * sinL + MARKER_XYZ[i + 2] * cosL;
    const y2 = MARKER_XYZ[i + 1] * cosP - z1 * sinP;
    const z2 = MARKER_XYZ[i + 1] * sinP + z1 * cosP;
    if (z2 <= HORIZON) continue;
    const mx = cx - x1 * R;
    const my = cy - y2 * R;
    if (mx < -12 || mx > s.width + 12 || my < -12 || my > s.height + 12) continue;
    const halo = s.markerHalo[m];
    if (halo !== 0) {
      fill.setColor(Skia.Color(halo));
      fill.setAlphaf(0.9);
      canvas.drawCircle(mx, my, ringR + 2.5, fill);
    }
    rings.addCircle(mx, my, ringR);
  }
  stroke.setColor(Skia.Color(s.accent));
  stroke.setAlphaf(0.85);
  stroke.setStrokeWidth(1.25);
  canvas.drawPath(rings.detach(), stroke);

  // Country names, biggest countries first. A name appears once it fits
  // inside its country at the current zoom, and never on top of another one.
  const font = s.labelFont;
  if (font && s.labelWidth.length > 0) {
    const textPaint = Skia.Paint();
    textPaint.setAntiAlias(true);
    textPaint.setColor(Skia.Color(s.labelColor));
    const haloPaint = Skia.Paint();
    haloPaint.setAntiAlias(true);
    haloPaint.setStyle(PaintStyle.Stroke);
    haloPaint.setStrokeJoin(StrokeJoin.Round);
    haloPaint.setStrokeWidth(3);
    haloPaint.setColor(Skia.Color(s.labelHalo));
    const h = LABEL_FONT_SIZE;
    const placed: number[] = [];
    let shown = 0;
    for (let o = 0; o < LABEL_ORDER.length && shown < MAX_LABELS; o++) {
      const i = LABEL_ORDER[o];
      const w = s.labelWidth[i];
      const size = LABEL_SIZE[i];
      const microstate = size === 0;
      if (microstate && zoom < MICROSTATE_LABEL_ZOOM) continue;
      const x1 = LABEL_XYZ[i * 3] * cosL - LABEL_XYZ[i * 3 + 2] * sinL;
      const z1 = LABEL_XYZ[i * 3] * sinL + LABEL_XYZ[i * 3 + 2] * cosL;
      const y2 = LABEL_XYZ[i * 3 + 1] * cosP - z1 * sinP;
      const z2 = LABEL_XYZ[i * 3 + 1] * sinP + z1 * cosP;
      if (z2 < 0.2) continue;
      // Shapes near the edge of the globe are foreshortened, so need more room.
      if (!microstate && w > 2 * Math.sin(Math.min(size, 1.2)) * R * LABEL_FIT * (0.4 + 0.6 * z2)) continue;
      const px = cx - x1 * R;
      const py = cy - y2 * R + (microstate ? ringR + 8 : 0);
      const left = px - w / 2 - 3;
      const right = px + w / 2 + 3;
      const top = py - h / 2 - 1;
      const bottom = py + h / 2 + 1;
      // Only whole names: never one cut off by the edge of the view…
      if (left < 2 || right > s.width - 2 || top < 2 || bottom > s.height - 2) continue;
      // …or by the edge of the globe: its farthest corner must be inside the disc.
      const fx = Math.abs(px - cx) + w / 2 + 2;
      const fy = Math.abs(py - cy) + h / 2;
      if (fx * fx + fy * fy > R * R * 0.94) continue;
      let clash = false;
      for (let k = 0; k < placed.length; k += 4) {
        if (left < placed[k + 2] && right > placed[k] && top < placed[k + 3] && bottom > placed[k + 1]) {
          clash = true;
          break;
        }
      }
      if (clash) continue;
      placed.push(left, top, right, bottom);
      const text = s.labelText[i];
      const baseline = py + h * 0.36;
      canvas.drawText(text, px - w / 2, baseline, haloPaint, font);
      canvas.drawText(text, px - w / 2, baseline, textPaint, font);
      shown++;
    }
  }

  // Find it: dots where wrong guesses landed…
  for (let i = 0; i < s.guessXYZ.length; i += 3) {
    const [gx, gy, gz] = toScreen(s.guessXYZ[i], s.guessXYZ[i + 1], s.guessXYZ[i + 2], t, R, cx, cy);
    if (gz <= HORIZON) continue;
    fill.setColor(Skia.Color(s.guessColor));
    fill.setAlphaf(1);
    canvas.drawCircle(gx, gy, 6, fill);
    stroke.setStrokeWidth(1.5);
    canvas.drawCircle(gx, gy, 6, stroke);
  }
  // …and an arrow from the latest one, aimed along the shortest route to the answer.
  if (s.arrowXYZ.length === 6) {
    const a = s.arrowXYZ;
    const [ax, ay, az] = toScreen(a[0], a[1], a[2], t, R, cx, cy);
    const [bx, by] = toScreen(a[3], a[4], a[5], t, R, cx, cy);
    const len = Math.hypot(bx - ax, by - ay);
    if (az > HORIZON && len > 1e-6) {
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      const nx = -uy;
      const ny = ux;
      const shaft = Skia.PathBuilder.Make();
      shaft.moveTo(ax + ux * 10, ay + uy * 10);
      shaft.lineTo(ax + ux * 42, ay + uy * 42);
      const head = Skia.PathBuilder.Make();
      head.addPoly(
        [
          { x: ax + ux * 56, y: ay + uy * 56 },
          { x: ax + ux * 40 + nx * 8, y: ay + uy * 40 + ny * 8 },
          { x: ax + ux * 40 - nx * 8, y: ay + uy * 40 - ny * 8 },
        ],
        true
      );
      const shaftPath = shaft.detach();
      const headPath = head.detach();
      // Dark underlay first, so the arrow reads on any background.
      stroke.setStrokeCap(StrokeCap.Round);
      stroke.setColor(Skia.Color(s.background));
      stroke.setAlphaf(0.9);
      stroke.setStrokeWidth(6);
      canvas.drawPath(shaftPath, stroke);
      stroke.setStrokeWidth(3);
      canvas.drawPath(headPath, stroke);
      stroke.setColor(Skia.Color(s.arrowColor));
      stroke.setAlphaf(1);
      stroke.setStrokeWidth(3);
      canvas.drawPath(shaftPath, stroke);
      fill.setColor(Skia.Color(s.arrowColor));
      fill.setAlphaf(1);
      canvas.drawPath(headPath, fill);
    }
  }

  if (fadeVertical || fadeHorizontal) {
    if (fadeVertical) fadeEdges(canvas, s.width, s.height, true);
    if (fadeHorizontal) fadeEdges(canvas, s.width, s.height, false);
    canvas.restore();
  }
}

export default function GlobeCanvas({
  size,
  width: widthProp,
  height: heightProp,
  layer = "political",
  focusedCountryId,
  masteryByCca3,
  highlights,
  guesses,
  flyToCountryId,
  onSelectCountry,
  onTap,
  showLabels,
}: GlobeProps) {
  const { colors } = useTheme();
  const t = useT();

  // Country names: on when exploring, off in games where they'd give the answer away.
  const labelsOn = showLabels ?? !onTap;
  const labelFont = useFont(Manrope_700Bold, LABEL_FONT_SIZE);
  const labels = useMemo(() => {
    if (!labelsOn || !labelFont) return { font: null, text: [] as string[], width: [] as number[] };
    const text = COUNTRIES.map((c) => t.country(c));
    return { font: labelFont, text, width: text.map((s) => labelFont.getTextWidth(s)) };
  }, [labelsOn, labelFont, t]);
  const globeThemeId = useAppStore((s) => s.globeTheme);
  const globeTheme = globeThemeId === "classic" ? undefined : GLOBE_THEME_BY_ID.get(globeThemeId);
  const radius = size / 2;
  const width = widthProp ?? size;
  const height = heightProp ?? size;
  const cx = width / 2;
  const cy = height / 2;

  // Honor the system "Reduce Motion" setting: jump instead of flying, and no glide after a flick.
  const reduceMotion = useReducedMotion();
  const reduceMotionSV = useSharedValue(reduceMotion);
  useEffect(() => {
    reduceMotionSV.value = reduceMotion;
  }, [reduceMotion, reduceMotionSV]);

  const lambda = useSharedValue(INITIAL_ROTATION.lambda);
  const phi = useSharedValue(INITIAL_ROTATION.phi);
  const zoom = useSharedValue(1);
  const savedZoom = useSharedValue(1);
  /** Sphere point under the dragging finger (null when the finger is off the globe). */
  const dragAnchor = useSharedValue<[number, number, number] | null>(null);
  /** Sphere point under the pinch's focal point, kept there while zooming. */
  const pinchAnchor = useSharedValue<[number, number, number] | null>(null);
  const pinching = useSharedValue(false);

  // ---- Colors for this render (recomputed only when data/theme change) ----
  const style = useMemo<FrameStyle>(() => {
    const scale = colors.densityScale.map((c) => hexToArgb(c));
    const highlightColor: Record<GlobeHighlight, number> = {
      correct: hexToArgb(colors.accentSecondary),
      wrong: hexToArgb(colors.ember),
      route: hexToArgb(colors.accent),
      target: hexToArgb(colors.ember),
      option: hexToArgb(colors.accentBright),
    };
    // Groups 0–4: the layer's sequential scale. Groups 5–9: game highlights.
    const groupColors = [...scale, highlightColor.correct, highlightColor.wrong, highlightColor.route, highlightColor.target, highlightColor.option];
    const groupAlphas = [0.65, 0.65, 0.65, 0.65, 0.65, 0.8, 0.8, 0.6, 0.85, 0.3];
    const HIGHLIGHT_GROUP: Record<GlobeHighlight, number> = { correct: 5, wrong: 6, route: 7, target: 8, option: 9 };
    const bucket = (value: number, breaks: readonly number[]) => {
      const i = breaks.findIndex((limit) => value < limit);
      return i === -1 ? breaks.length : i;
    };

    const featureGroup = FEATURE_IDS.map((id) => {
      const highlight = highlights?.[id];
      if (highlight) return HIGHLIGHT_GROUP[highlight];
      const c = COUNTRY_BY_ID.get(id);
      if (layer === "population") return c?.population ? bucket(c.population, POPULATION_BREAKS) : -1;
      if (layer === "density") return c?.population && c.areaKm2 ? bucket(c.population / c.areaKm2, DENSITY_BREAKS) : -1;
      if (layer === "mastery") {
        // Unlit until practiced, then warming up through the scale as the score rises.
        const score = masteryByCca3?.get(id) ?? 0;
        return score <= 0 ? -1 : Math.min(4, Math.floor(score / 20));
      }
      return -1;
    });

    // Microstates have no outline to fill, so a highlight (or focus) fills their ring instead.
    const markerHalo = MARKER_IDS.map((id) => {
      const highlight = highlights?.[id];
      if (highlight) return highlightColor[highlight];
      if (id === focusedCountryId) return hexToArgb(colors.accentBright);
      return 0;
    });

    // Names read as light text on dark oceans and dark text on light ones (Antique map, School atlas).
    const lightOcean = globeTheme?.labelStyle ? globeTheme.labelStyle === "dark" : luminance(globeTheme?.ocean?.[1] ?? colors.globeBase) > 0.45;
    const labelColor = lightOcean ? hexToArgb(globeTheme?.outline ?? "#1E2A36", 0.95) : hexToArgb("#F3ECDA", 0.92);
    const labelHalo = lightOcean ? hexToArgb(globeTheme?.land ?? "#F4EEDC", 0.85) : hexToArgb(globeTheme?.ocean?.[2] ?? colors.background, 0.8);

    const guessXYZ = (guesses ?? []).flatMap((g) => lonLatToXYZ(g.at));
    const withArrow = [...(guesses ?? [])].reverse().find((g) => g.toward);
    const arrowXYZ = withArrow?.toward ? [...lonLatToXYZ(withArrow.at), ...lonLatToXYZ(withArrow.toward)] : [];

    return {
      guessXYZ,
      arrowXYZ,
      guessColor: hexToArgb(colors.ember),
      arrowColor: hexToArgb(colors.accentBright),
      width,
      height,
      radius,
      ocean: globeTheme?.ocean
        ? [hexToArgb(globeTheme.ocean[0]), hexToArgb(globeTheme.ocean[1]), hexToArgb(globeTheme.ocean[2])]
        : [hexToArgb(colors.globeHighlight), hexToArgb(colors.globeBase), hexToArgb(colors.globeEdge)],
      accent: hexToArgb(globeTheme?.outline ?? colors.accent),
      landColor: hexToArgb(globeTheme?.land ?? colors.background),
      landAlpha: globeTheme?.land ? globeTheme.landAlpha ?? 0.9 : 0,
      borderWidth: globeTheme?.borderWidth ?? 0.75,
      extrudeColor: globeTheme?.extrude ? hexToArgb(globeTheme.extrude) : 0,
      glowColor: globeTheme?.glow ? hexToArgb(globeTheme.glow) : 0,
      rimColor: globeTheme?.rim ? hexToArgb(globeTheme.rim) : 0,
      background: hexToArgb(colors.background),
      outlineAlpha: (globeTheme?.borderAlpha ?? 0.55) * (layer === "political" ? 1 : 0.65),
      groupColors,
      groupAlphas,
      featureGroup,
      markerHalo,
      labelFont: labels.font,
      labelText: labels.text,
      labelWidth: labels.width,
      labelColor,
      labelHalo,
    };
  }, [colors, globeTheme, layer, masteryByCca3, highlights, guesses, focusedCountryId, width, height, radius, labels]);

  const picture = useDerivedValue(
    () => createPicture((canvas) => drawGlobe(canvas, lambda.value, phi.value, zoom.value, style), { width, height }),
    [style, width, height]
  );

  // ---- Fly-to ----
  const flyTo = useCallback(
    (cca3: string) => {
      const country = COUNTRY_BY_ID.get(cca3);
      if (!country) return;
      const target = rotationToCenter(country.latlng[0], country.latlng[1]);
      const timing = { duration: reduceMotion ? 0 : FLY_MS, easing: Easing.out(Easing.cubic) };
      lambda.value = withTiming(nearestAngle(lambda.value, target.lambda), timing);
      phi.value = withTiming(target.phi, timing);
    },
    [lambda, phi, reduceMotion]
  );

  useEffect(() => {
    if (flyToCountryId) flyTo(flyToCountryId);
  }, [flyToCountryId, flyTo]);

  // ---- Taps (resolved on the JS thread; only happens once per tap) ----
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;
  const onSelectRef = useRef(onSelectCountry);
  onSelectRef.current = onSelectCountry;
  const selectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (selectTimer.current) clearTimeout(selectTimer.current);
    },
    []
  );

  const handleTap = useCallback(
    (x: number, y: number, l: number, p: number, z: number) => {
      const hit = hitTest(x, y, { rotation: { lambda: l, phi: p }, radius: radius * z, cx, cy });
      if (onTapRef.current) {
        onTapRef.current(hit);
        return;
      }
      const id = hit.countryId;
      if (!id) return;
      tapFeedback();
      flyTo(id);
      if (selectTimer.current) clearTimeout(selectTimer.current);
      selectTimer.current = setTimeout(() => onSelectRef.current?.(id), 380);
    },
    [radius, cx, cy, flyTo]
  );

  // ---- Gestures (callbacks are UI-thread worklets) ----
  const pan = usePanGesture({
    minDistance: 2,
    maxPointers: 1,
    onBegin: (e) => {
      "worklet";
      // Touching the globe stops any glide or fly-to, and grabs the point under the finger.
      cancelAnimation(lambda);
      cancelAnimation(phi);
      const R = radius * zoom.value;
      dragAnchor.value = screenToSphere((e.x - cx) / R, (e.y - cy) / R, lambda.value, phi.value);
    },
    onUpdate: (e) => {
      "worklet";
      if (pinching.value) return;
      const R = radius * zoom.value;
      const u = (e.x - cx) / R;
      const v = (e.y - cy) / R;
      const grabbed = dragAnchor.value;
      if (grabbed) {
        // Keep the grabbed spot exactly under the finger.
        const rot = solveAnchorRotation(grabbed, u, v, lambda.value, phi.value);
        if (rot) {
          lambda.value = rot[0];
          phi.value = rot[1];
          return;
        }
      }
      // Finger off the globe (or past the pole limit): rotate by the movement instead…
      const k = RAD2DEG / R;
      lambda.value += e.changeX * k;
      phi.value = Math.max(-80, Math.min(80, phi.value + e.changeY * k));
      // …and grab again as soon as the finger is back over the globe.
      dragAnchor.value = screenToSphere(u, v, lambda.value, phi.value);
    },
    onDeactivate: (e) => {
      "worklet";
      if (pinching.value || reduceMotionSV.value) return;
      // A flick keeps the globe turning, slowing down like a real one.
      const k = RAD2DEG / (radius * zoom.value);
      lambda.value = withDecay({ velocity: e.velocityX * k, deceleration: FLICK_DECELERATION });
      phi.value = withDecay({ velocity: e.velocityY * k, deceleration: FLICK_DECELERATION, clamp: [-80, 80] });
    },
  });
  const pinch = usePinchGesture({
    onBegin: () => {
      "worklet";
      cancelAnimation(lambda);
      cancelAnimation(phi);
    },
    onActivate: (e) => {
      "worklet";
      pinching.value = true;
      savedZoom.value = zoom.value;
      const R = radius * zoom.value;
      pinchAnchor.value = screenToSphere((e.focalX - cx) / R, (e.focalY - cy) / R, lambda.value, phi.value);
    },
    onUpdate: (e) => {
      "worklet";
      zoom.value = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, savedZoom.value * e.scale));
      // Zoom toward the fingers: the spot between them stays put (two-finger drags pan, too).
      const grabbed = pinchAnchor.value;
      if (!grabbed) return;
      const R = radius * zoom.value;
      const rot = solveAnchorRotation(grabbed, (e.focalX - cx) / R, (e.focalY - cy) / R, lambda.value, phi.value);
      if (rot) {
        lambda.value = rot[0];
        phi.value = rot[1];
      }
    },
    onFinalize: () => {
      "worklet";
      pinching.value = false;
      savedZoom.value = zoom.value;
      dragAnchor.value = null; // a finger left on screen re-grabs on its next move
    },
  });
  const tap = useTapGesture({
    maxDuration: 280,
    maxDistance: 10,
    onActivate: (e) => {
      "worklet";
      scheduleOnRN(handleTap, e.x, e.y, lambda.value, phi.value, zoom.value);
    },
  });
  const gesture = useSimultaneousGestures(useCompetingGestures(tap, pan), pinch);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={{ width, height }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("globe.a11y")}
        testID="globe"
        accessibilityHint={
          onTap
            ? t("globe.gameHint")
            : t("globe.exploreHint")
        }
      >
        <Canvas style={{ width, height }}>
          <Picture picture={picture} />
        </Canvas>
      </View>
    </GestureDetector>
  );
}
