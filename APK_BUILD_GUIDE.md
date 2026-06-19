# Build the Orthodontic Patient Tracker APK with EAS (free)

Your project is already **EAS-ready**. The following files have been prepared for you:
- `/app/frontend/app.json` — renamed to `OrthoTracker`, package `com.drsukrit.orthotracker`, permissions & usage strings added
- `/app/frontend/eas.json` — `preview` profile builds an `.apk`, `production` profile builds an `.aab` for the Play Store

You'll run the actual build on **Expo's cloud servers**, not on Emergent, using the free tier of your own Expo account.

---

## STEP 1 — Get the code onto your computer

Pick whichever you prefer:

**Option A (recommended): push to GitHub from Emergent**
1. In the Emergent top-bar, click **"Save to GitHub"**.
2. Accept the prompts, pick a repo name (e.g. `ortho-tracker`) and click **Push**.
3. On your computer: `git clone https://github.com/<you>/ortho-tracker.git && cd ortho-tracker/frontend`

**Option B: download a zip**
1. In Emergent, use **"Download code"** (from the same menu as Save to GitHub).
2. Unzip → open a terminal inside the `frontend/` folder.

---

## STEP 2 — Install Node + the EAS CLI (one-time)

1. Install **Node.js LTS** from https://nodejs.org (v20 or newer).
2. Open a terminal in the `frontend/` folder and run:
   ```bash
   npm install -g eas-cli
   npm install          # installs all project dependencies
   ```

---

## STEP 3 — Create a free Expo account + log in

1. Sign up at **https://expo.dev/signup** (free, no credit card needed).
2. In the terminal:
   ```bash
   eas login
   ```
   Enter the same email + password you just signed up with.

---

## STEP 4 — Link this project to your Expo account

From the `frontend/` folder:
```bash
eas init
```
- When asked "Which account?" pick yourself.
- When asked "Existing project or create new?" choose **Create new**.
- This adds an `extra.eas.projectId` to `app.json` — commit it.

---

## STEP 5 — Kick off the APK build

```bash
eas build -p android --profile preview
```

What happens now:
1. EAS uploads your source to Expo's servers.
2. It installs dependencies, generates a keystore (you can say **Yes** to "generate new keystore"), compiles, signs.
3. Build takes **~12–20 minutes** on the free queue. You can close the terminal — the build continues on Expo's servers.
4. When done you'll see a link like `https://expo.dev/accounts/<you>/projects/ortho-tracker/builds/<id>` → open it → click **"Install"** or **"Download"** for the `.apk` file.

---

## STEP 6 — Install the APK on your phone

1. Email / AirDrop / WhatsApp the `.apk` to your Android phone (or scan the QR from the Expo build page).
2. On the phone, tap the file.
3. Android will say "Install from unknown sources blocked" → tap **Settings** → allow your browser/file-manager to install.
4. Tap **Install**. Done. The app works fully **offline**, exactly like the preview.

---

## STEP 7 (optional) — Play Store ready build later

When you're ready for the Play Store, swap `preview` for `production`:
```bash
eas build -p android --profile production
```
That produces an `.aab` (Android App Bundle) which is what the Play Console requires. Upload it at **https://play.google.com/console**. A Play Developer account is $25 one-time (Google's fee — unrelated to Emergent / Expo).

---

## Free-tier limits & costs (FYI)

| Item | Cost |
|---|---|
| Emergent credits for this APK build | **0** |
| Expo account | Free |
| EAS Build — Android free queue | **30 free builds / month**. 12–20 min each. More than enough for this app. |
| EAS Build — priority (instant) queue | $19/month, optional |
| Play Store developer account | $25 one-time (Google) |
| App Store developer account (iOS) | $99/year (Apple) |

---

## Troubleshooting

- **`eas login` fails** → ensure you verified your Expo email.
- **Build fails on "Gradle"** → usually a missing field in `app.json`. Re-run `eas init` and push again.
- **App installs but crashes on launch** → run `eas build -p android --profile preview --clear-cache`. Works 99% of the time.
- **AsyncStorage data wiped after reinstall** → that's Android: uninstalling clears app storage. **Always export a JSON backup from the app before reinstalling.**

That's it — one terminal, ~20 minutes, one free APK. Enjoy.
