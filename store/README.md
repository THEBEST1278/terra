# Publishing Terra

Everything needed for Google Play and the App Store. The listing text, screenshots and graphics live in this folder; the build setup is in `app.json` and `eas.json`.

| | |
| --- | --- |
| App name (home screen) | Terra |
| Store name | Terra: Geography Globe (localized in `listing.json`) |
| App ID (both stores) | `com.thebest1278.terra` (change it in `app.json` before the first upload if you want another; it can't change after) |
| Privacy policy | https://thebest1278.github.io/terra/privacy.html (`public/privacy.html`, published with the web app) |
| Support URL | https://github.com/THEBEST1278/terra/issues |
| Category | Education (App Store secondary: Games › Trivia) |
| Price | Free, no in-app purchases, no ads |

## What's in this folder

| File | Use it for |
| --- | --- |
| `listing.json` | All store text, in en / es / fr / de / pt. Character limits are checked by a test. |
| `screenshots/<lang>/iphone-6.9/` | App Store screenshots, 1290×2796 (the 6.9" slot; Apple scales them for smaller iPhones). |
| `screenshots/<lang>/android-phone/` | Google Play phone screenshots, 1080×1920. |
| `feature-graphic.png` | Google Play feature graphic, 1024×500. |
| `icon-512.png` | Google Play icon, 512×512. |
| `icon-1024.png` | App Store icon, 1024×1024 (EAS also sends it with the build). |
| `captions.json` | Screenshot headlines (7 per language; the 6th says "Free. No ads. No in-app purchases."). Regenerate with `npm run store:screenshots -- --lang all`. |

### Which `listing.json` field goes where

| Field | Google Play | App Store |
| --- | --- | --- |
| `appName` (≤30) | App name | Name |
| `subtitle` (≤30) | — | Subtitle |
| `shortDescription` (≤80) | Short description | — |
| `promotionalText` (≤170) | — | Promotional text |
| `keywords` (≤100) | — | Keywords |
| `description` (≤4000) | Full description | Description |
| `whatsNew` (≤500) | Release notes | What's New |

Store languages: en-US, es-ES, fr-FR, de-DE, pt-BR.

## Answers for the store forms

Terra keeps everything on the device and sends nothing anywhere, so these are short.

**Google Play: Data safety**
- Does your app collect or share any of the required user data types? **No.**
- Is all user data encrypted in transit? Not applicable (no data leaves the device).
- Do you provide a way for users to request deletion? Not applicable (uninstalling deletes everything).

**App Store: App Privacy**
- Data collection: **Data Not Collected.**
- Tracking: **No.**

**Content rating (Play IARC questionnaire / App Store age rating)**
- Category: Reference, News, or Educational.
- No violence, sexual content, profanity, drugs, gambling, user-generated content, chat, location sharing or purchases.
- Expected result: **Everyone / 4+**.
- The Religion section on country pages shows Pew Research population estimates as a chart. It's factual, not religious content.

**Other questions**
- Ads: **No.**
- Target audience (Play): 13+ is simplest. You can include under-13s, since Terra collects nothing, but choosing children puts the app under Google's Families policy and adds review steps.
- Export compliance (App Store): Terra uses no non-exempt encryption (`ITSAppUsesNonExemptEncryption` is already set to false).
- Sign-in required? **No.** App review needs no demo account.
- Government, health or financial features: **None.**

## Step by step

### 1. One-time setup
1. Create a free Expo account at https://expo.dev and run `npx eas-cli login`.
2. Run `npx eas-cli init` in this repository. It links the project to your account and adds its ID to `app.json`; commit that change.

### 2. Android (Google Play)
1. Create a Google Play developer account ($25, once) at https://play.google.com/console.
2. Test build for your own phone: `npm run build:android:test`, then open the link EAS prints on your Android phone to install the APK.
3. Store build: `npm run build:android` (an `.aab`; EAS creates and keeps the signing key for you).
4. In Play Console:
   1. Create the app "Terra: Geography Globe" and fill in the store listing from `listing.json` and this folder's images.
   2. Fill in the forms above.
   3. Upload the `.aab` to **Testing › Closed testing**. `npm run submit:android` can do the upload once you've added a Google service account key; see https://docs.expo.dev/submit/android/.
5. New personal developer accounts must run a closed test with **at least 12 testers for 14 days** before Production opens. Invite friends by email, and ask them to keep the app installed for the whole two weeks.
6. Then apply for production access and release. Review usually takes a few days.

### 3. iPhone (App Store)
1. Join the Apple Developer Program ($99 a year).
2. `npm run build:ios`. EAS creates the certificates; no Mac needed.
3. `npm run submit:ios` uploads to App Store Connect. Test it yourself in TestFlight.
4. In App Store Connect, fill in the listing, privacy and age rating from above, add the screenshots and submit for review (usually 1–3 days).

### Updates later
Each `npm run build:android` / `build:ios` increases the build number automatically. For a user-visible release, also raise `version` in `app.json` (1.0.0 → 1.1.0), update `whatsNew` in `listing.json`, and build again.

## Before you submit
- [ ] Decide on the final app name and ID (see the table at the top).
- [ ] Merge to `main` and turn on GitHub Pages (Settings › Pages › Source: GitHub Actions), so the privacy policy link works.
- [ ] Install the Android test build and play through each mode once, including the daily reminder notification.
- [ ] Optional: localized screenshots for other languages are already in `screenshots/`. Upload each set to its matching store language.
