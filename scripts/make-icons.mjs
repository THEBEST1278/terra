// Draws Terra's app icon: a cartoon desk globe (the same colours as the
// in-app Cartoon globe) on a brass stand, with real coastlines from Natural
// Earth. Writes every icon size the app, web build and stores use.
//
// Re-run from the repo root with (none of these are app dependencies):
//   npm install d3-geo@3.1.1 world-atlas@2.0.2 topojson-client@3 --no-save && node scripts/make-icons.mjs
// Needs Playwright with Chromium to rasterize. Afterwards, regenerate the
// Play feature graphic with `npm run store:screenshots`, and public/og.jpg
// if you want the link preview to match.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const require = createRequire(import.meta.url);
const { geoOrthographic, geoPath } = require("d3-geo");
const topojson = require("topojson-client");
const { chromium } = require("playwright");
const land110 = require("world-atlas/land-110m.json");

const INK = "#0B2A4F"; // outlines
const BRASS = "#D9B25A";
const BRASS_LIGHT = "#FFE7A3";
const PIN = "#E4553C";
const CREAM = "#FFF6DD";
const TILT = -23; // Earth's axial tilt, as on a real desk globe

/** The globe, centred at (cx, cy) with radius r. 1:110m coastlines: bold shapes, no speckle of tiny islands. */
function globe(cx, cy, r, { pin = true } = {}) {
  const topo = land110;
  const land = topojson.feature(topo, topo.objects.land);
  const proj = geoOrthographic().rotate([25, -18, TILT + 11]).scale(r).translate([cx, cy]).clipAngle(90).precision(0.2);
  const d = geoPath(proj)(land);
  const u = r / 100;
  const [px, py] = proj([-9.1, 38.7]); // the pin: Lisbon, looking out over the Atlantic
  const id = `g${Math.round(r)}`;
  return `
  <defs>
    <radialGradient id="${id}sea" cx="36%" cy="30%" r="78%"><stop offset="0%" stop-color="#8FE4FF"/><stop offset="45%" stop-color="#2E9BEA"/><stop offset="100%" stop-color="#0F4FA3"/></radialGradient>
    <radialGradient id="${id}shade" cx="38%" cy="32%" r="72%"><stop offset="62%" stop-color="#062347" stop-opacity="0"/><stop offset="100%" stop-color="#062347" stop-opacity="0.45"/></radialGradient>
    <radialGradient id="${id}glow" cx="50%" cy="50%" r="50%"><stop offset="66%" stop-color="#7FD8FF" stop-opacity="0.5"/><stop offset="100%" stop-color="#7FD8FF" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
  </defs>
  <circle cx="${cx}" cy="${cy}" r="${r * 1.22}" fill="url(#${id}glow)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}sea)"/>
  <g clip-path="url(#${id}clip)">
    <path d="${d}" transform="translate(${u * 0.6},${u * 3.2})" fill="#4F8F3F"/>
    <path d="${d}" fill="#B8EE8C" stroke="#EAFFD6" stroke-width="${u * 2.2}" stroke-linejoin="round"/>
    <path d="${d}" fill="#B8EE8C" stroke="#3E6A39" stroke-width="${u * 1.1}" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}shade)"/>
    <ellipse cx="${cx - r * 0.38}" cy="${cy - r * 0.46}" rx="${r * 0.3}" ry="${r * 0.16}" transform="rotate(-35 ${cx - r * 0.38} ${cy - r * 0.46})" fill="#fff" opacity="0.38"/>
  </g>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="${u * 2.4}"/>
  ${pin ? `<g transform="translate(${px},${py}) scale(${u * 1.15})"><path d="M0,0 C-3,-6 -9,-10 -9,-17 A9,9 0 1 1 9,-17 C9,-10 3,-6 0,0Z" fill="${PIN}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="0" cy="-17" r="3.4" fill="${CREAM}"/></g>` : ""}`;
}

/** The brass meridian ring, tilted with the axis, with degree marks and pivot caps. */
function meridian(cx, cy, R, w) {
  const arc = `M${cx},${cy - R} A${R},${R} 0 0,1 ${cx},${cy + R}`;
  return `<g transform="rotate(${TILT} ${cx} ${cy})">
    <path d="${arc}" fill="none" stroke="${INK}" stroke-width="${w + w * 0.47}" stroke-linecap="round"/>
    <path d="${arc}" fill="none" stroke="${BRASS}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="${arc}" fill="none" stroke="${BRASS_LIGHT}" stroke-width="${w * 0.2}" stroke-dasharray="${w * 0.07} ${w * 1.33}" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy - R}" r="${w * 0.67}" fill="${BRASS}" stroke="${INK}" stroke-width="${w * 0.23}"/>
    <circle cx="${cx}" cy="${cy + R}" r="${w * 0.67}" fill="${BRASS}" stroke="${INK}" stroke-width="${w * 0.23}"/>
  </g>`;
}

/** Arm from the ring's lower pivot down to a round brass base. */
function stand(cx, cy, R) {
  const t = (TILT * Math.PI) / 180;
  const [bx, by] = [cx - R * Math.sin(t), cy + R * Math.cos(t)]; // lower pivot after tilting
  const footY = cy + R + 95;
  const arm = `M${bx},${by} Q${bx - 10},${footY - 40} ${cx},${footY - 34}`;
  return `
    <path d="${arm}" fill="none" stroke="${INK}" stroke-width="40" stroke-linecap="round"/>
    <path d="${arm}" fill="none" stroke="${BRASS}" stroke-width="26" stroke-linecap="round"/>
    <path d="M${cx - 34},${footY - 34} h68 l22,30 h-112 z" fill="${BRASS}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <rect x="${cx - 150}" y="${footY - 6}" width="300" height="44" rx="22" fill="${BRASS}" stroke="${INK}" stroke-width="7"/>
    <rect x="${cx - 120}" y="${footY + 2}" width="150" height="9" rx="4.5" fill="${BRASS_LIGHT}" opacity="0.8"/>`;
}

function sparkle(x, y, s) {
  return `<path d="M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z" fill="${BRASS_LIGHT}"/>`;
}

const BACKGROUND = `
  <defs><radialGradient id="bg" cx="50%" cy="42%" r="72%"><stop offset="0%" stop-color="#1F4A75"/><stop offset="55%" stop-color="#12304F"/><stop offset="100%" stop-color="#0B1B2E"/></radialGradient></defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${[[0.13, 0.14, 1], [0.87, 0.1, 0.75], [0.1, 0.62, 0.6], [0.9, 0.58, 0.9], [0.82, 0.86, 0.55], [0.2, 0.9, 0.5]].map(([x, y, k]) => sparkle(x * 1024, y * 1024, 24 * k)).join("")}`;

/** The full desk globe in a 1024 box. */
const DESK = `${stand(512, 455, 335)}${globe(512, 455, 295)}${meridian(512, 455, 335, 30)}`;

/** Favicon: just the globe and ring, bigger in the frame. */
const SMALL = `${globe(512, 512, 380)}${meridian(512, 512, 440, 46)}`;

const svg = (body, { bg = false, scale = 1 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? BACKGROUND : ""}<g transform="translate(${512 * (1 - scale)},${512 * (1 - scale)}) scale(${scale})">${body}</g></svg>`;

const OUTPUTS = [
  // iOS / store / web: full-bleed square (the platforms round the corners).
  ["assets/images/icon.png", svg(DESK, { bg: true }), 1024],
  ["store/icon-1024.png", svg(DESK, { bg: true }), 1024],
  ["store/icon-512.png", svg(DESK, { bg: true }), 512],
  ["public/icon-512.png", svg(DESK, { bg: true }), 512],
  ["public/icon-192.png", svg(DESK, { bg: true }), 192],
  ["public/apple-touch-icon.png", svg(DESK, { bg: true }), 180],
  // Android adaptive foreground: everything inside the central safe circle; app.json supplies the background colour.
  ["assets/images/adaptive-icon.png", svg(DESK, { scale: 0.64 }), 1024],
  // Splash: transparent, shown on the ink background.
  ["assets/images/splash-icon.png", svg(DESK, { scale: 0.92 }), 1024],
  ["assets/images/favicon.png", svg(SMALL, { bg: true }), 48],
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, art, size] of OUTPUTS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${art.replace('width="1024" height="1024" viewBox', `width="${size}" height="${size}" viewBox`)}</body></html>`);
  mkdirSync(dirname(file), { recursive: true });
  // Store icons must not have an alpha channel, so only the adaptive foreground and splash are transparent.
  const transparent = file.includes("adaptive-icon") || file.includes("splash-icon");
  await page.locator("svg").screenshot({ path: file, omitBackground: transparent });
  console.log("Wrote", file);
}
await browser.close();
