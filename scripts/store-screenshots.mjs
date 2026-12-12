#!/usr/bin/env node
/**
 * Store screenshots and graphics, made from the real app (its web build).
 *
 *   npm run store:screenshots                 # English
 *   npm run store:screenshots -- --lang es    # or es, fr, de, pt, or all
 *   npm run store:screenshots -- --no-build   # reuse an existing dist/
 *
 * Writes to store/screenshots/<lang>/<size>/NN-<screen>.jpg:
 *   iphone-6.9     1290×2796  (App Store, 6.9" iPhone; also accepted for smaller sizes)
 *   android-phone  1080×1920  (Google Play, 9:16)
 * plus store/feature-graphic.png (Google Play, 1024×500) and the store icons.
 *
 * Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
 * Progress shown in the shots is demo data, seeded into the browser only.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("This script needs Playwright: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const args = process.argv.slice(2);
const langArg = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "en";
const LANGS = langArg === "all" ? ["en", "es", "fr", "de", "pt"] : [langArg];
const captions = JSON.parse(fs.readFileSync(path.join(root, "store/captions.json"), "utf8"));
const dist = path.join(root, "dist");

const TARGETS = {
  "iphone-6.9": { width: 1290, height: 2796 },
  "android-phone": { width: 1080, height: 1920 },
};
/** The phone the app is captured on (CSS px × 3 = 1290×2796, a 6.9" iPhone). */
const PHONE = { width: 430, height: 932, scale: 3 };

if (!args.includes("--no-build")) {
  console.log("Exporting the web app…");
  execSync("npx expo export --platform web --output-dir dist", { cwd: root, stdio: "inherit", env: { ...process.env, TERRA_BASE_URL: "" } });
}

// ---- A tiny static server for dist/ (with the same page fallbacks as GitHub Pages) ----
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".wasm": "application/wasm", ".ttf": "font/ttf", ".json": "application/json", ".ico": "image/x-icon" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  const file = path.join(dist, p);
  const candidates = p === "/" ? [path.join(dist, "index.html")] : [file, file + ".html", path.join(file, "index.html")];
  const hit = candidates.find((c) => c.startsWith(dist) && fs.existsSync(c) && fs.statSync(c).isFile()) ?? path.join(dist, "+not-found.html");
  res.writeHead(200, { "Content-Type": TYPES[path.extname(hit)] || "application/octet-stream" });
  fs.createReadStream(hit).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;

// ---- Demo progress (deterministic), so Profile and Learn look lived-in ----
function demoData() {
  const today = new Date();
  const day = (offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    return d;
  };
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const countries = ["FRA", "DEU", "ITA", "ESP", "PRT", "GBR", "JPN", "CHN", "IND", "BRA", "ARG", "MEX", "USA", "CAN", "EGY", "KEN", "NGA", "ZAF", "AUS", "NZL", "TUR", "GRC", "NOR", "SWE", "FIN", "POL", "UKR", "PER", "CHL", "COL", "THA", "VNM", "IDN", "KOR", "MAR", "IRN", "SAU", "PAK", "NLD", "BEL", "CHE", "AUT"];
  const categories = ["flag", "capital", "shape", "locate"];
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const progress = [];
  countries.forEach((countryId, i) => {
    categories.forEach((category, k) => {
      if ((i + k) % 3 === 2) return;
      const stability = 4 + rand() * (i < 14 ? 160 : 40);
      progress.push({
        countryId,
        category,
        box: Math.min(5, Math.round(stability / 30)),
        correctCount: 2 + Math.round(rand() * 6),
        incorrectCount: Math.round(rand() * 2),
        dueAt: day(-Math.round(rand() * 20)).toISOString(),
        lastReviewedAt: day(Math.round(rand() * 10)).toISOString(),
        stability,
        difficulty: 3 + rand() * 4,
      });
    });
  });
  const activity = [];
  for (let offset = 83; offset >= 0; offset--) {
    // A 23-day current streak, with lighter, patchier weeks before it.
    const played = offset < 23 || rand() < 0.55;
    if (!played) continue;
    const n = 3 + Math.round(rand() * (offset < 23 ? 14 : 8));
    for (let j = 0; j < n; j++) {
      const correct = rand() < 0.82;
      activity.push({ date: ymd(day(offset)), timestamp: day(offset).toISOString(), countryId: countries[j % countries.length], category: categories[j % 4], correct, xpEarned: correct ? 10 : 0 });
    }
  }
  const unlocked = ["first_flag", "ten_correct", "fifty_correct", "hundred_correct", "streak_3", "streak_7", "bearings_10", "favorites_5", "route_par", "mystery_solved", "passport_1", "navigator_25", "sharp_shooter"];
  const achievements = unlocked.map((achievementId, i) => ({ achievementId, unlockedAt: day(40 - i * 3).toISOString() }));
  const stamps = ["european_capitals", "nordic_lands", "south_america"].map((expeditionId, i) => ({ expeditionId, earnedAt: day(30 - i * 9).toISOString() }));
  return {
    "terra:web:progress": JSON.stringify(progress),
    "terra:web:activity": JSON.stringify(activity),
    "terra:web:achievements": JSON.stringify(achievements),
    "terra:passport": JSON.stringify(stamps),
    "terra:favorites": JSON.stringify(["JPN", "PER", "NOR", "NZL", "MAR"]),
    "terra:profile": JSON.stringify({ name: "Alex", avatar: "🦊" }),
    "terra:friends": JSON.stringify([
      { id: "f1", name: "Maya", avatar: "🐼", wins: 4, losses: 2, ties: 1, codes: [], lastPlayedAt: day(1).toISOString() },
      { id: "f2", name: "Leo", avatar: "🦁", wins: 2, losses: 3, ties: 0, codes: [], lastPlayedAt: day(4).toISOString() },
      { id: "f3", name: "Sam", avatar: "🐧", wins: 5, losses: 1, ties: 0, codes: [], lastPlayedAt: day(9).toISOString() },
    ]),
  };
}

// ---- Touch helpers (the globe reacts to real touches) ----
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function touchDrag(cdp, x0, y0, x1, y1, steps = 20) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps, id: 1 }] });
    await wait(16);
  }
  await wait(150);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function pinch(cdp, x, y, from, to, steps = 12) {
  const pts = (d) => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts(from) });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pts(from + ((to - from) * i) / steps) });
    await wait(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

/** Each screen: how to get there, captured as a full-phone PNG. */
const SCREENS = [
  {
    key: "home",
    async capture(page, cdp) {
      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      await wait(3500);
      const box = await page.getByTestId("globe").boundingBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await touchDrag(cdp, cx - 120, cy - 125, cx + 5, cy + 15);
      await wait(1500);
      await pinch(cdp, cx, cy, 30, 95);
      await wait(1200);
    },
  },
  {
    key: "country",
    async capture(page) {
      await page.goto(`${BASE}/country/JPN`, { waitUntil: "networkidle" });
      await wait(2000);
    },
  },
  {
    key: "findit",
    async capture(page, cdp) {
      await page.goto(`${BASE}/quiz/locate`, { waitUntil: "networkidle" });
      await wait(3500);
      const box = await page.getByTestId("globe").boundingBox();
      // One miss, so the distance-and-direction hint shows.
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width * 0.3, y: box.y + box.height * 0.62, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await wait(1500);
    },
  },
  {
    key: "route",
    async capture(page) {
      await page.goto(`${BASE}/travel-route?from=LAO&to=ZWE`, { waitUntil: "networkidle" });
      await wait(3000);
      for (const id of ["CHN", "AFG", "IRN", "IRQ", "JOR"]) {
        await page.getByTestId(`route-move-${id}`).click();
        await wait(500);
      }
      await wait(1500);
    },
  },
  {
    key: "mystery",
    async capture(page) {
      await page.goto(`${BASE}/mystery/practice`, { waitUntil: "networkidle" });
      await wait(2000);
      await page.getByTestId("mystery-next-clue").click();
      await wait(300);
      await page.getByTestId("mystery-next-clue").click();
      await wait(300);
      await page.getByTestId("mystery-next-clue").click();
      await wait(800);
    },
  },
  {
    key: "free",
    async capture(page) {
      // The free Cartoon globe style.
      await page.evaluate(() => localStorage.setItem("terra:globeTheme", "cartoon"));
      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      await wait(3500);
      await page.evaluate(() => localStorage.setItem("terra:globeTheme", "classic"));
    },
  },
  {
    key: "profile",
    async capture(page) {
      await page.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
      await wait(2500);
    },
  },
];

// ---- Composition: headline on top, the app below in a rounded "phone" ----
const fontData = (file) => fs.readFileSync(path.join(root, "node_modules/@expo-google-fonts/fraunces", file)).toString("base64");
const DISPLAY_FONT = fontData("600SemiBold/Fraunces_600SemiBold.ttf");

function frameHtml({ width, height }, caption, shotBase64) {
  const pad = Math.round(width * 0.07);
  const captionSize = Math.round(width * 0.066);
  const shotHeight = Math.round(height * 0.76);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Display; src: url(data:font/ttf;base64,${DISPLAY_FONT}); }
    html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
    body { background: radial-gradient(circle at 70% 20%, #23415f 0%, #0E1B29 62%); display: flex; flex-direction: column; align-items: center; }
    h1 { font-family: Display, Georgia, serif; color: #F3ECDA; font-size: ${captionSize}px; line-height: 1.12; text-align: center; margin: ${pad * 1.1}px ${pad}px 0; font-weight: 600; letter-spacing: -0.5px; }
    .bar { width: ${Math.round(width * 0.12)}px; height: ${Math.max(4, Math.round(width * 0.006))}px; background: #C9A24B; border-radius: 99px; margin: ${Math.round(pad * 0.45)}px 0 ${Math.round(pad * 0.6)}px; }
    img { height: ${shotHeight}px; border-radius: ${Math.round(shotHeight * 0.045)}px; box-shadow: 0 ${pad * 0.3}px ${pad}px rgba(0,0,0,.55); border: ${Math.max(3, Math.round(width * 0.006))}px solid rgba(201,162,75,.55); }
  </style></head><body><h1>${caption}</h1><div class="bar"></div><img src="data:image/png;base64,${shotBase64}"></body></html>`;
}

const browser = await chromium.launch();
try {
  for (const lang of LANGS) {
    const context = await browser.newContext({
      viewport: { width: PHONE.width, height: PHONE.height },
      deviceScaleFactor: PHONE.scale,
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
      locale: lang,
    });
    const data = { ...demoData(), "terra:language": lang };
    await context.addInitScript((entries) => {
      if (sessionStorage.getItem("terra:seeded")) return;
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
      sessionStorage.setItem("terra:seeded", "1");
    }, data);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const raw = {};
    for (const screen of SCREENS) {
      await screen.capture(page, cdp);
      raw[screen.key] = (await page.screenshot({ type: "png" })).toString("base64");
      console.log(`  ${lang} ${screen.key}`);
    }
    await context.close();

    const frame = await browser.newPage({ deviceScaleFactor: 1 });
    for (const [name, size] of Object.entries(TARGETS)) {
      const outDir = path.join(root, "store/screenshots", lang, name);
      fs.mkdirSync(outDir, { recursive: true });
      await frame.setViewportSize(size);
      for (const [i, screen] of SCREENS.entries()) {
        await frame.setContent(frameHtml(size, captions[lang][screen.key], raw[screen.key]), { waitUntil: "load" });
        await frame.evaluate(() => document.fonts.ready);
        await frame.screenshot({ path: path.join(outDir, `${String(i + 1).padStart(2, "0")}-${screen.key}.jpg`), type: "jpeg", quality: 90 });
      }
    }
    await frame.close();
    console.log(`Wrote store/screenshots/${lang}/`);
  }

  // Google Play feature graphic (1024×500), and the store icons.
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const icon = fs.readFileSync(path.join(root, "assets/images/icon.png")).toString("base64");
  const italic = fs.readFileSync(path.join(root, "node_modules/@expo-google-fonts/fraunces/500Medium_Italic/Fraunces_500Medium_Italic.ttf")).toString("base64");
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Display; src: url(data:font/ttf;base64,${DISPLAY_FONT}); }
    @font-face { font-family: Italic; src: url(data:font/ttf;base64,${italic}); }
    html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: radial-gradient(circle at 75% 45%, #1c3550 0%, #0E1B29 62%); }
    .wrap { display: flex; align-items: center; height: 100%; padding: 0 72px; gap: 56px; }
    img { width: 260px; height: 260px; border-radius: 58px; box-shadow: 0 18px 50px rgba(0,0,0,.45); }
    h1 { font-family: Display, serif; color: #F3ECDA; font-size: 112px; margin: 0; letter-spacing: -2px; line-height: 1; }
    p { font-family: Italic, serif; color: #C9A24B; font-size: 38px; margin: 14px 0 0; line-height: 1.2; }
    small { display: block; font-family: sans-serif; color: rgba(243,236,218,.75); font-size: 22px; margin-top: 22px; letter-spacing: .5px; }
  </style></head><body><div class="wrap"><img src="data:image/png;base64,${icon}"><div><h1>Terra</h1><p>Explore the world,<br>one country at a time</p><small>Free · No ads · No in-app purchases</small></div></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, "store/feature-graphic.png") });
  await page.close();
  fs.copyFileSync(path.join(root, "public/icon-512.png"), path.join(root, "store/icon-512.png"));
  fs.copyFileSync(path.join(root, "assets/images/icon.png"), path.join(root, "store/icon-1024.png"));
  console.log("Wrote store/feature-graphic.png and store icons");
} finally {
  await browser.close();
  server.close();
}
