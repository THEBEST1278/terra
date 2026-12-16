# Terra

A geography-learning app you explore instead of memorize: a gesture-driven
globe, a rich page for every one of the world's 194 countries, and
spaced-repetition quizzes that make it stick. Fully offline, no accounts, no
API keys. In English, Spanish, French, German and Portuguese.

Built with Expo (SDK 58), Expo Router, React Native Skia, Reanimated 4,
Gesture Handler 3 and SQLite. Runs on iOS, Android and the web.

## Run it

```bash
npm install
npx expo start          # then press i / a, or scan the QR code with Expo Go
npx expo start --web    # or run it in a browser
```

Requires Node 22+. The project tracks the current Expo SDK, which is the one
the Expo Go app in the stores runs. If Expo Go ever complains about a native
module, use a development build instead: `npx expo prebuild` then
`npx expo run:ios` / `npx expo run:android`.

`npm install` also copies Skia's CanvasKit (`canvaskit.wasm`) into `public/`
for the web build (the `postinstall` script); it's git-ignored.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests (Jest via `jest-expo`) |
| `npm run check` | Typecheck + tests, the same gate CI runs |
| `npm run data` | Regenerate `src/data/countries.ts` and `worldBorders.json` (see *Data*) |
| `npm run flags` | Regenerate `src/data/flags.ts` (the bundled SVG flags) |
| `npm run regional-flags` | Regenerate `src/data/regionalFlagImages.ts` after changing `assets/regional-flags` |
| `node scripts/prepare-languages.mjs` | Regenerate `src/data/languageTexts.ts` from the `udhr` package (see the script's header) |
| `node scripts/make-icons.mjs` | Redraw the app icon, Android adaptive icon, splash, favicon and web/store icons (see the script's header for its one-off installs) |

CI (`.github/workflows/ci.yml`) runs the typecheck, the tests and a web
export on every push to `main` and on every pull request.

### Publishing to the app stores

`store/README.md` is the launch guide. It covers the app IDs (`com.thebest1278.terra`), EAS build
profiles (`eas.json`), the privacy policy (`public/privacy.html`), the store listing in five
languages (`store/listing.json`), ready-made screenshots and graphics, and answers for the
stores' privacy and rating forms. Store screenshots are generated from the real app with
`npm run store:screenshots` (needs Playwright).

### Web version (GitHub Pages)

Every push to `main` publishes the web app to GitHub Pages
(`.github/workflows/deploy-web.yml`), at
`https://<owner>.github.io/<repo>/`, for this repository
https://thebest1278.github.io/terra/. One-time setup: in the repository's
**Settings → Pages → Build and deployment**, set **Source** to **GitHub
Actions**.

How it works on a static host:
- The site lives under `/terra/`, so the workflow builds with
  `TERRA_BASE_URL=/terra` (read by `app.config.ts`). Local builds leave it
  unset and serve from `/`.
- Every country, quiz, expedition and game page is pre-rendered
  (`generateStaticParams`), so links to them open directly.
- Pages that can't be pre-rendered, like challenge links
  (`/challenge/7KQ2X9MB`), get `404.html`, a copy of the app shell that opens
  the right screen in the browser.
- Shared links show a preview card (`public/og.jpg`), and phones can add Terra
  to the home screen (`public/manifest.json`).

## What's inside

### Explore
- **The globe** (`src/components/globe/`): a hand-rolled orthographic
  projection, the same trick antique globes and atlases use, drawn with
  React Native Skia. Gestures update shared values on the UI thread and a
  worklet re-projects the whole map into a single `SkPicture` each frame, so
  dragging never re-renders React. The spot you grab stays under your finger,
  a flick keeps it spinning, and pinching zooms toward your fingers, up to
  12×, deep enough to tap Luxembourg. Country names appear as soon as they
  fit inside their country, biggest first and never overlapping, so zooming
  into Europe reads like an atlas. The only markers are small rings for the 29
  microstates too small to have an outline at this scale. Tap any country to
  fly there. Each frame projects every outline into one reusable buffer and
  draws it once for both fill and border, with no per-point garbage. Four
  layers, each with a plain-language legend:
  **Borders**, **Population** (how many people), **Density** (how crowded,
  explained without assuming anyone knows what a km² looks like) and
  **Mastery**, where countries light up as you learn them.
- **Country pages** for all 194 countries, with a crisp SVG flag and the numbers put in everyday
  terms ("about the size of Belgium", "more crowded than 93% of countries",
  "#77 of 194"): population (World Bank, 2025), area, density, coordinates, languages, currencies, calling code, internet
  domain, land neighbors you can hop between, religious composition (Pew
  Research Center), plus hand-written history, culture, nature, food and
  landmarks, and a "did you know" for each.
- **Search** by country or capital, accent-insensitive ("sao tome" finds
  São Tomé and Príncipe) and ranked by how well the name matches.

### Learn
- **7 quiz categories**, all generated from the data above, so there's no
  separate quiz content to maintain: Flags and Capitals (194 countries),
  Currencies (194), Landmarks (194), Shapes and **Find it** (165,
  the countries with a usable outline at this map scale) and Neighbors (155;
  island nations have no land neighbors).
- **Find it on the globe**: no multiple choice. You rotate the globe and
  tap where the country is, with **three tries** per country. Each miss says
  how far away the country is (to its nearest edge) and which way, in words
  (no arrow pointing at the answer).
  Points drop with each wrong try: **3 / 2 / 1**, or 0 if you run out.
  Finds that took more than one try are graded "Hard" for FSRS, so they come
  back sooner. The reveal flies to the answer and says what the country
  borders. Tapping a country's marker always
  counts, which keeps small countries fair, and "I don't know — show me" is
  there for anyone who can't (or won't) use the gesture. Play 10 rounds, or
  **Endless**: countries keep coming (due reviews first) while it tracks how
  many you've found, your streak, and your best streak ever.
- **Fair questions.** Exactly one choice is ever right: distractors never
  repeat, never include a currency the country *also* uses, a landmark it
  shares with a neighbor, or a flag that looks identical at emoji size (Chad
  and Romania, Indonesia and Monaco, and so on). Two of the three
  wrong answers come from the same region, so you can't solve questions by
  elimination.
- **Guess the Language** (marked *Hard*; `src/quiz/languageGuess.ts`): a real
  sentence in one of 103 languages, written in its own script with no
  romanization (Arabic, Hebrew, Georgian, Ge'ez, Gurmukhi, Inuktitut
  syllabics, Japanese, Thaana, Tibetan…),
  and you tap a country where it's spoken. Any such country counts (Arabic
  from Morocco to Oman). Three tries, scored like Find it; each miss says how
  far and which way the nearest place it's spoken is, then hints at the
  script and region. The reveal names the language, where it's spoken and
  what the sentence means in your language. Rounds are 10 sentences, 6 of
  them in non-Latin scripts. The sentences are from official translations of
  the Universal Declaration of Human Rights (Articles 1, 3, 6, 9, 13, 15 and
  20), generated into `src/data/languageTexts.ts`; a test checks every one is
  written in its own script.
- **Regional Flags** (`src/data/regionalFlags.ts`, `src/quiz/regionalFlags.ts`):
  181 flags below the country level, such as Texas, Bavaria, Quebec, Entre Ríos,
  Gibraltar and Guam. Play all of them or one pack: US states (49), Canadian
  provinces and territories (13), Australian states and territories (8),
  German states (16), Spanish regions (19), Brazilian states (27) or
  territories and dependencies (45). England, Scotland, Wales and Entre Ríos
  appear in "All". Rounds are 10 flags with four choices, and the wrong
  choices come from the same pack (Texas against other US states). A study
  grid shows every flag in a pack, and the results list the ones you missed.
  It's a standalone game: it doesn't affect country mastery or reviews.
- **Spaced repetition with FSRS-6** (`src/quiz/fsrs.ts`, `srs.ts`): the
  modern memory model behind Anki's scheduler. Each (country, category) pair
  tracks *stability* (how long the memory lasts) and *difficulty*, and comes
  back when the predicted chance of recalling it drops to 90%: 2 days, then
  11, 46, 157… while answers stay right, and in 10 minutes after a miss.
  Same-day repeats don't inflate stability, so cramming can't fake mastery.
  The implementation is dependency-free and bit-identical to the reference
  (`ts-fsrs`) across 240,000 random reviews. Sessions serve overdue reviews
  first, then material you've never seen.
- **Mastery** (`src/quiz/mastery.ts`): per country, *how well* you know what
  you've tried × *how much* of the country you've explored, across the
  categories that actually apply to it. Eight levels, Explorer → Legend.
- **Daily challenges**: a Country of the Day, a 60-second Speed Round, and
  a numbered **Daily Quiz that's the same for everyone**: five questions
  seeded from the date (no server needed), one attempt per day, and a
  spoiler-free result to share:

  ```
  Terra Daily #323 🌍 4/5
  🟩🟩🟥🟩🟩
  🗿🤝🚩🏛️🔷
  ```
- **Challenge a friend**: play 10 Find it countries, then send a code (and a
  link) so a friend gets the *same* 10 and sees your score to beat. The code
  packs a random seed and your score into 8 characters (Crockford base32, so
  it survives being read aloud), so no server is needed. Enter a code from
  the Learn tab, or open the link.
- **Travel Route**: get from one country to another by crossing land
  borders, in as few moves as you can. Par is the shortest possible route
  (breadth-first search over the border graph). There's nothing to set up:
  each round is **5 routes at random distances**, anywhere from 2 to 14
  borders, all different, with shorter trips likelier than long treks
  (`PAR_WEIGHTS` in `src/quiz/travelRoute.ts`). No country starts or ends two
  routes in a round. (The longest land trip on Earth is Lesotho to
  Timor-Leste, at 18.)

  Move by tapping a neighbor on the globe or a chip below it. The globe shows
  your trail, the destination, where you can go next and country names, and
  after each move it says how far the destination is and which way. Scoring
  is 3 points at par, 2 for a small detour and 1 for a bigger one. Detours
  scale with the trip: 2 and 5 extra moves on short routes, a quarter and 60%
  of par on long ones.
- **Mystery Country**: up to eight clues, from vague to specific
  (continent, population, area, neighbors, region, currency, the capital's
  first letter, then the flag), and you can guess any time. Fewer clues, more
  points (6 down to 1). A wrong guess reveals the next clue and says how far
  away the mystery country is from your guess, and which way. Clues never name
  the answer: "Albanian lek" becomes "lek", and "Australia and New Zealand"
  becomes "Australasia". There's a **daily mystery**, the same for everyone,
  with a spoiler-free result to share, plus unlimited practice:

  ```
  Terra Mystery #326 🕵️
  Solved with 3 clues
  🟥⬜🟩
  ```
- **Practice anything**: a single country, a whole expedition, one category,
  or a mixed review.

### Progress
- **45 achievements**, each with a real, computable condition
  (`src/gamification/achievements.ts`). Tap a badge to see how to earn it.
- **10 expeditions**: curated journeys like Silk Road, Island Nations and
  Countries of the Equator, each with a fact-checked country list (enforced
  by tests) and its own practice mode.
- **Passport stamps and globe styles**: finishing an expedition stamps your
  passport (kept for good, even if mastery fades later). Stamps unlock globe
  styles in Profile: **Antique map** (1 stamp), **School atlas** (3),
  **Night lights** (5) and **Aurora** (all 10).
- **Stats**: XP, daily and longest streaks, a 12-week activity heatmap,
  accuracy, and mastery per continent.
- **Daily reminder** (iOS and Android): pick a time (or Off) in Profile. Terra
  schedules local notifications a few days ahead, skips days you've already
  played, and on the last day a streak can be saved says so ("Keep your
  5-day streak alive"). Tapping one opens the Learn tab. Nothing leaves the
  device.
- **Languages**: English, Spanish, French, German and Portuguese, following
  the phone's language or picked in Settings. All UI text, quiz questions,
  country, region and continent names, achievements, expeditions and numbers
  (decimal commas, "1,5 Mrd.") are translated; search matches country names
  in the chosen language as well as English. The hand-written country
  stories (history, culture, nature, food, landmarks and fun facts) are
  translated too, for all 194 countries. Only language and currency names
  are still English (the app says so).
- **Accessibility**: screen-reader labels throughout, text that follows the
  phone's text-size setting (dense badges and pills cap their scaling so
  nothing overflows), and **reduced motion**: with the system setting on,
  the globe jumps instead of flying and stops instead of gliding, and
  buttons don't bounce.
- **Appearance**: System, Light or Dark, remembered between launches.

## Project structure

```
app/                     Expo Router routes (thin wrappers around screens)
src/
  components/            globe, quiz, country, gamification, search, ui primitives
  screens/               one file per screen
  quiz/                  question generators, SRS, mastery, session builder, answer recorder
  gamification/          achievements, expeditions, streaks
  services/              persistence (SQLite on native, *.web.ts localStorage on web)
  data/                  generated country data, border geometry, hand-written content
  theme/                 design tokens and theme provider
  i18n/                  translations: en.ts is the source of truth, es/fr/de/pt are typed against it
  hooks/, store/, utils/
scripts/prepare-data.mjs data generator
scripts/prepare-flags.mjs bundles the SVG flags
```

Pure logic (quiz generation, SRS, mastery, streaks, projection math,
search) is kept free of storage and UI, and that's where the tests live
(`src/**/__tests__`).

### Storage

On iOS and Android everything is stored in SQLite: one row per
(country, category) for spaced repetition (with an FSRS migration via
`PRAGMA user_version`; older Leitner records are converted on their next
answer, not reset), an append-only activity log for streaks/XP/heatmap, and
unlocked achievements. The web app uses drop-in `*.web.ts` versions of the
same stores backed by `localStorage` (Metro picks them automatically).
`expo-sqlite` does run on the web now, but it needs `SharedArrayBuffer`,
which means cross-origin-isolation headers that many static hosts can't
set, so the lighter fallback stays.

## Data

`src/data/countries.ts` and `src/data/worldBorders.json` are **generated**,
so don't hand-edit them. To regenerate:

```bash
npm install world-countries@5.1.0 world-atlas@2.0.2 topojson-client@3 --no-save
npm run data
```

The upstream versions are pinned so the output is reproducible. Places where
the upstream data is stale or wrong for quiz purposes are fixed in one
documented table (`DATA_CORRECTIONS` in `scripts/prepare-data.mjs`), each
with its reason. Examples: Bulgaria's switch to the euro, Zimbabwe's ZiG,
Cuba's abolished convertible peso, and Sri Lanka wrongly listed as sharing a
land border with India. Neighbor lists only reference countries that exist in
the app (no Western Sahara, Gibraltar or placeholder codes).

Translated country stories live in `src/data/stories/<lang>/NN.json`, twelve
countries per file, in the same order as the English. Anything missing falls
back to English, item by item. After adding or renaming a file, run
`node scripts/stories-index.mjs` to regenerate `src/data/stories/index.ts`.
`src/data/__tests__/stories.test.ts` checks that every country is covered,
that each item lines up with the English one, and that no year or other
3+ digit number was lost or added in translation.
`src/data/countryContent.ts` (history, culture, nature, food, landmarks) is
hand-written and never touched by the generator.

### Sources and attribution

- **Country attributes**: [`world-countries`](https://github.com/mledoze/countries) (ODbL).
- **Border geometry**: Natural Earth via [`world-atlas`](https://github.com/topojson/world-atlas) (public domain), simplified to 1:110m. 165 of the 194 countries have outlines at this scale; the 29 smallest (Vatican City, Monaco, Tuvalu and others) appear as markers.
- **Population**: World Bank, *Population, total* (SP.POP.TOTL), via [`datasets/population`](https://github.com/datasets/population) (ODC-PDDL), 2025 figures; Vatican City uses the Holy See's 2024 estimate, since the World Bank doesn't cover it.
- **Flags**: [`country-flag-icons`](https://gitlab.com/catamphetamine/country-flag-icons) (MIT), bundled as SVG.
- **Guess the Language sentences**: official translations of the Universal Declaration of Human Rights (OHCHR), from the Unicode UDHR project via the [`udhr`](https://github.com/wooorm/udhr) package (MIT). A few sentences with typos in the source (Hebrew, Hindi) are left out.
- **Regional flags**: state, province and region flags from Wikimedia Commons via [`fonttools/region-flags`](https://github.com/fonttools/region-flags) and [`redoper1/flags`](https://github.com/redoper1/flags) (public domain); territory flags from `country-flag-icons` (MIT); Entre Ríos drawn for Terra. Bundled as 360 px WebP; details in `assets/regional-flags/SOURCES.md`.
- **Country names in other languages**: the translations shipped with `world-countries` (ODbL).
- **Religious composition**: Pew Research Center, *The Future of World Religions* (2020 estimates), via [`datasets/world-religion-projections`](https://github.com/datasets/world-religion-projections). **CC BY 4.0: attribution is required** wherever this data ships; the app shows it under every religion chart.

## Roadmap

1. ~~Foundation~~: architecture, design system, data, globe.
2. ~~Content~~: narrative content and religion data for all 194 countries.
3. ~~Learning engine~~: 7 quiz modes, spaced repetition, mastery.
4. ~~Gamification~~: achievements, stats, daily challenges, expeditions.
5. **Polish and reach** (in progress): screen-reader labels, web support,
   a GPU-rendered globe, FSRS scheduling, Find it, a shareable Daily, SVG
   flags, five languages, reminders, friend challenges, dynamic type and
   reduced motion, Travel Route, Mystery Country, passport stamps, globe
   styles, a hosted web version and translated country stories are done.
   Next: an Android build, a home-screen widget (needs a development build),
   then sync, an AI tutor, and a textured 3D globe.

## Known gaps

- **No home-screen widget yet.** `expo-widgets` supports one on iOS and
  Android, but it needs a development build (it can't run in Expo Go) and,
  for iOS, an Apple developer account to sign the widget extension.
- **Language and currency names are English-only** ("Japanese",
  "Japanese yen"), even in the other four languages.
- **Challenges compare two scores**, not a leaderboard: there's no server.
- **Reminders are native-only**: browsers get no notifications.
- **No Map Puzzle mode yet** (dragging shapes into place).
- **Travel Route follows the data's land borders**, which include a few
  through overseas territories (France borders Brazil via French Guiana, Spain
  borders Morocco via Ceuta and Melilla). They're real, but can surprise.
- **Local-only.** No accounts, sync or leaderboards by design so far.
- **No live or volatile facts** (heads of state, GDP); those need a live
  data source rather than a bundled file.
- **Web storage is per-browser** (`localStorage`), so clearing site data
  resets progress.
- **The web build downloads CanvasKit** (~8 MB of WebAssembly, ~3 MB
  compressed) the first time the globe is shown. Native apps don't.

## Changelog

### Regional Flags, and no more food quiz (December 2026)

- The globe is the whole screen now, on the Globe tab and in Find it,
  Challenges, Guess the Language and Travel Route. It hangs in space (stars
  that drift as it turns, an atmosphere glow, shading toward the edge), zooms
  in until the map fills the screen, and the game's cards float on top. In
  the games, the camera swoops in on the answer and back out for the next
  question. With the Classic style, land now has a soft fill.
- Steadier zooming: a finger landing or lifting mid-pinch no longer makes the
  globe jump, pinching back out after hitting the zoom limit responds right
  away, and letting go after a pinch never sends the globe spinning.
- Guess the Language has fewer Cyrillic languages (just Russian, Serbian
  and Mongolian) and ten new ones from more places and scripts: Uyghur,
  Punjabi (Gurmukhi), Gujarati, Kannada, Inuktitut (syllabics), Kurdish,
  Welsh, Navajo, Aymara and Tetum. 103 languages in all.
- No more arrow pointing at the answer in Find it, Challenges and Guess the
  Language. A miss still says how far off you were and which way.
- New **Guess the Language** mode (marked Hard): read a real sentence in one
  of 103 languages, in its own script, and tap where it's spoken on the
  globe.
- Travel Route has no options any more: every round is 5 routes at random
  distances (2 to 14 borders). The trip-length picker and "Plan your own
  trip" are gone.
- New app icon: the Cartoon globe as a brass desk globe, tilted on its axis,
  with a pin on the map. Drawn from real coastlines by
  `scripts/make-icons.mjs`, which writes every size (app, Android adaptive,
  splash, favicon, web and store icons). The link preview and Play feature
  graphic use it too.
- New **Regional Flags** mode: 181 state, province, region and territory
  flags (Texas, Bavaria, Entre Ríos, Gibraltar, Guam and more) in seven packs,
  with a study grid and a list of the flags you missed. Names are translated
  into all five languages.
- The food quiz is gone. Dishes are still on every country page, but there
  are no food questions in any mode (quizzes, Daily, Speed Round), and the
  World Foodie achievement went with them. Old food progress is ignored, so
  mastery is now out of seven categories.
- Not included yet: Minnesota and Utah (their 2024 flags aren't in the
  sources), Northern Ireland (no official flag), and other Argentine
  provinces and Mexican states.

### Country stories in five languages (December 2026)

- History, culture, nature, food, landmarks and fun facts for all 194
  countries are now in Spanish, French, German and Portuguese, not just
  English. Country pages, the Did you know? card and the explanations after
  landmark quiz answers all use them.
- Landmarks use their usual local names (Torre Eiffel, Schloss Neuschwanstein);
  dishes keep their own names with a translated description.
- A test checks every translation against the English: same number of
  history entries, dishes and landmarks, and every year and figure kept.

### Language Lab (December 2026)

- Every country page has a **Language Lab**: hello, goodbye and "how are you?"
  in the languages spoken there (115 languages, `src/data/phrases.ts`).
  Phrases are shown as written, with a romanized guide for non-Latin scripts;
  there's no audio. Sign languages and the few languages without reliable
  phrases are listed as "also spoken".
- The source credits moved from the bottom of every country page to
  Settings › Data sources. The religion chart keeps its Pew Research credit,
  which its license requires next to the data.

### Profile, friends, settings and a cartoon globe (December 2026)

- **Profile** has a header with your name, avatar and level (100 more XP per
  level), plus a **Friends** list. Save the people you trade challenge codes
  with, and Terra keeps your head-to-head record. It's stored on the device,
  with no accounts.
- **Settings** has its own screen, grouped rows with each setting's current
  value: name and avatar, daily reminder, language, appearance, globe style,
  privacy policy, data sources and version.
- **Cartoon globe style**, free from the start: bright blue sea, raised green
  land with a light rim, and a glowing atmosphere.
- Store listing: says up front that Terra is free, with no ads and no in-app
  purchases. There's a 7th screenshot for it, and a line on the feature graphic.

### Longer trips and a cleaner globe (December 2026)

- **Travel Route** has Short, Long and Epic trips (up to 16 borders) and
  "Plan your own trip" (any start and destination with a land route).
- **The globe** has no more colored dots: country names appear as they fit,
  and microstates get a small ring. Dragging is smoother, with about 35% less
  drawing work per frame in a scripted web benchmark, even with the names.
  Names stay hidden in Find it.
- Find it is no longer listed twice on the Learn tab.

### New games, rewards and a web address (November 2026)

- **Travel Route** and **Mystery Country** (with a shareable daily mystery),
  on a new 2×2 games grid on the Learn tab. Both count toward XP and streaks
  and have their own achievements.
- **Passport stamps** for completed expeditions, which unlock four new
  **globe styles**.
- **Hosted web version** on GitHub Pages, with pre-rendered pages, working
  challenge links, link previews and Add to Home Screen.

### Players and reach (November 2026)

- **SVG flags** everywhere instead of emoji, so the flag quiz works on
  Windows browsers too.
- **Five languages** (English, Spanish, French, German, Portuguese) with a
  language setting; a test fails if any language misses a key or uses a
  placeholder the English text doesn't provide.
- **Daily reminders** with a streak warning on the day it matters.
- **Challenge a friend** in Find it, via a short code or link.
- **Reduced motion** and **text-size** support.
- Expedition descriptions on the Expeditions list no longer cut off.

### Feedback round (November 2026)

- Quick facts never truncate: long values wrap and take the full row, and
  area, density and population get an everyday comparison.
- Globe: zoom up to 12× (was 2.6×) toward your fingers; the grabbed point
  stays under your finger; flicks glide; edges fade instead of ending in a
  box; far-side and off-screen countries are skipped each frame (about 40%
  less work at normal zoom, about 70% when zoomed in) and markers are batched.
- The old "Population" layer actually showed density, which is why China and
  India looked different. There are now separate Population and Density
  layers, each explained in plain words.
- Endless mode for Find it.
- Find it gives three tries per country, with distance-and-direction hints
  after each miss and 3/2/1/0 points; re-tapping a country or spot you
  already tried doesn't cost a try.

### Expo SDK 58, Skia globe, FSRS, Find it, shareable Daily (November 2026)

- **Upgraded Expo SDK 52 → 58** (React 19.3, React Native 0.88, Reanimated
  4, Gesture Handler 3, TypeScript 6), so the project runs in today's Expo
  Go. Notable migration fixes: `app/+html.tsx` must now render
  `useServerDocumentContext()`'s nodes (otherwise web pages ship with no
  scripts), and the splash screen moved to the `expo-splash-screen` plugin.
- **Globe rendered with Skia** on the UI thread (see *Explore*).
- **Fixed: the globe was a mirror image**, with east drawn on the left
  (Madagascar west of Africa), since the very first version, and dragging
  down tipped it up. Regression tests now pin the orientation.
- **FSRS-6 scheduling** replaces the Leitner boxes (see *Learn*).
- **Find it on the globe**, a new quiz category and a Navigator achievement.
- **Daily Quiz is the same for everyone**, with a shareable result.
- 115 unit tests.

### Review pass (November 2026)

**Bugs fixed**
- Population was missing for all 194 countries (the source dataset has no
  population field), so the Population globe layer was blank and every
  country page showed "—". Population now comes from the World Bank.
- Neighbor questions could crash a quiz session, leaving it stuck on "Building
  your session…": several countries listed territories (Western Sahara, Hong
  Kong, Kosovo's placeholder code and others) as neighbors.
- Quiz questions could have duplicate choices (e.g. "Euro" twice) or two
  correct answers (a shared currency, a dish or landmark found in two
  countries). Zimbabwe's "currency" was the Botswana pula.
- Island nations and microstates could never reach Legend status, because
  mastery assumed all 7 categories applied to every country.
- The globe drew the hidden half of countries near the horizon mirrored
  across its visible face, and every meridian had a stray chord across it.
  Tapping now works anywhere inside a country, not only on its marker.
- Shape quiz silhouettes of Russia and Fiji were squashed (they straddle
  the 180° meridian), and high-latitude countries were stretched.
- Achievements earned on the last question of a quiz weren't detected until
  the next quiz (the final answer was still being saved).
- The Speed Round timer could be stretched by a throttled JS timer, and
  double taps could score one question twice.
- Facts corrected: the Island Nations expedition included three countries
  that share land borders; Countries of the Equator was missing Gabon,
  Somalia and São Tomé and Príncipe; South America was missing Guyana and
  Suriname; "First Flag" unlocked on any correct answer.
- The web build showed a blank page (no web support in `expo-sqlite`).
- Smaller fixes: Profile labeled the 12-week heatmap "30-day activity"; the
  continent chart overflowed phones narrower than ~400pt; back/close buttons
  did nothing on deep links; the country header ignored the notch and Dynamic
  Island; bold text set via `fontWeight` fell back to the system font on
  Android; search ignored accents; corrupted saved data could crash the Learn
  tab; a hung storage read could keep the splash screen up forever; the theme
  choice wasn't saved (and had no UI).

**Added**: real app icon and splash screen, Appearance setting, expedition
practice, achievement details, XP earned per session, density, coordinates
and landlocked info on country pages, heatmap legend, screen-reader labels
throughout, 84 unit tests and CI.
