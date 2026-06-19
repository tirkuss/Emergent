# OrthoTracker — Chronological Prompt Log

A reusable reference for similar mobile-app projects. Each entry shows the user's prompt verbatim (paraphrased lightly only when extremely long), what was built, and which files / techniques were involved.

---

## 1. Initial brief — full app spec
> *"Act as an expert MIT App Inventor developer. I want to build an orthodontic patient tracker app. Home screen with search, add patient, scrollable list, import/export, about. Add Patient form (name/phone/address/clinic/complaint/treatment plan/start date/notes/photos). Patient profile with review appointments, edit history, confirm-on-exit, PDF export. Import/export all data. About section with creator info. Fully offline."*

**Built:** Initial Expo Router app skeleton + AsyncStorage + 7 screens (`index`, `add-patient`, `patient/[id]`, `patient/edit/[id]`, `patient/review/[id]`, `import-export`, `about`) + design guidelines via `design_agent_full_stack` + parallel MIT App Inventor walkthrough document.
**Key files:** `app/*.tsx`, `src/storage.ts`, `src/pdf.ts`, `/app/MIT_APP_INVENTOR_GUIDE.md`.

## 2. Pivot to dual deliverable
> *"Go for option C, okay with all the suggestions clarifications. Include emergent and Dr. Sukrit in the about screen."*

**Built:** Confirmed dual deliverable — fully working Expo app + textual MIT App Inventor guide. About screen credits set.

## 3. Deployment costing
> *"How many more credits needed to deploy the app. Stop working on the MIT guide."*

**Resolved via `support_agent`:** 50 credits/month for Emergent native deployment of Expo web preview. APK build via Expo EAS = 0 Emergent credits.

## 4. APK cost question
> *"How many credits to build apk?"*

**Resolved:** 0 Emergent credits. EAS Build runs on Expo's free tier (30 builds/month).

## 5. Walk me through EAS build
> *"Walk me through EAS build. Help me build an apk file for this app."*

**Built:** Added `eas.json`, updated `app.json` with bundle id `com.drsukrit.orthotracker` + permissions, wrote `/app/APK_BUILD_GUIDE.md` with 6-step walkthrough.

## 6. Six-bug post-test report
> *"Add patient — keyboard closes per keystroke. 7 photos delete previous patients. 11 photos can't save. Make sure every patient saved by app clock. PDF named after name+address. Persistent global lists. Path-based storage and image compression. Fix typing, AsyncStorage overwrite, memory overload, JSON size, no-merge logic, tightly coupled state. Add image compression. Generate corrected repo structure. Make sure ✅ stable TextInput, ✅ no overwrite, ✅ image compression, ✅ max image limit, ✅ unique timestamp IDs, ✅ Zustand store, ✅ PDF includes images, ✅ clinic-ready layout, ✅ proper detail screen with export, ✅ stable integration."*

**Root-caused & shipped:**
1. **Typing reset** — removed inline `Field` component (was remounting TextInput on every keystroke); each input now owns its own `useState`.
2. **Data loss** — introduced **Zustand store** with safe-merge writes (re-read disk → mutate → write).
3. **Memory crash on 7+ images** — switched to **path-based storage**: `expo-image-manipulator` compresses to 1280 px / q=0.6 → ~120 KB / file at `FileSystem.documentDirectory/patient-photos/`.
4. **AsyncStorage 6 MB ceiling** — only file paths stored in JSON; payload tiny.
5. **No persistence/merge** — store has `addPatient/updatePatient/addReview/replaceAll/deletePatientById` all routing through `mergeWrite()`.
6. **Tight coupling** — single source of truth via Zustand selectors.
7. **Timestamp IDs** — `Date.now()-<random36>`.
8. **PDF named** `<name>-<address>.pdf` with inline base64 images.
9. **Photo limits** — 20/patient, 15/review.
**Files created/changed:** `src/store.ts` (new), `src/photos.ts` (new), `src/pdf.ts`, `src/storage.ts`, all screens.

## 7. Make this an Expo app
> *"Make this into an app using Expo, tell the steps."*

**Provided:** Two-path walkthrough (Expo Go for instant testing; `eas build -p android --profile preview` for permanent APK). Cost = 0 Emergent credits.

## 8. Storage capacity question
> *"How are the patient details stored? Maximum patients? When does it slow down?"*

**Answered:** Two-tier storage (AsyncStorage for text, FileSystem for compressed JPGs). Comfortable up to ~2,000 patients; AsyncStorage 6 MB cap kicks in around 5,000–10,000. Recommended SQLite migration when crossing 2,000.

## 9. Image-experience overhaul
> *"Fix cropping behavior. Full-screen viewer with zoom/pan/swipe. Grid + list layout. Image compression + caching + lazy loading + thumbnail tier. Edit existing reviews with audit trail. Pagination / lazy loading."*

**Built:**
- `src/components/PhotoGallery.tsx` — grid/list toggle, `expo-image` caching, lazy via FlatList virtualisation.
- Custom in-house **full-screen viewer** (`react-native-gesture-handler` + `react-native-reanimated`): pinch-zoom 1×–5×, pan when zoomed, double-tap toggle, horizontal swipe.
- **Thumbnail tier**: `saveCompressedPhoto` now writes both `<…>.jpg` (1280 px) **and** `<…>_thumb.jpg` (240 px / ~15 KB).
- **Review edit screen** `app/patient/review-edit/[reviewId].tsx` + store `updateReview/deleteReview` actions; every edit logs to `patient.editHistory`.
- All photo previews refactored to use thumbnails; profile photo card switched to `<PhotoGallery>`.

## 10. Latest issues (this prompt)
> *"App crashes when toggling list/grid in profile. Profile doesn't show photo thumbnails (opens correctly). Add 'Showing X of Y' + sticky A–Z headers + jump-to-search. List all prompts."*

**Root-caused & shipped:**
1. **Toggle crash** — `FlatList`'s `numColumns` cannot be changed in place. Added `key={layout}` to force remount on toggle.
2. **No thumbnails** — older photos saved before the thumbnail tier have no `_thumb.jpg`. Created `<SmartThumb>` component that falls back to the full-res URI on `onError`. Works for both old and new photos.
3. **Section list with sticky A–Z + jump-to-search** — replaced home FlatList with `SectionList`; sticky letter headers (`stickySectionHeadersEnabled`); right-edge alphabet rail jumps via `scrollToLocation`; "Showing X of Y" pill (when filtering) or "N patients · A–Z rail →" (when viewing all).
4. **Prompt log** — this file.

---

## Reusable techniques (lessons learned)

| Concern | Pattern |
|---|---|
| Stable text inputs | Each field gets its own `useState`. Never define helper components inside the render body. |
| Multi-write race conditions | Zustand store with safe-merge: re-read disk → mutate → write. |
| Large blobs in AsyncStorage | Don't. Move to `FileSystem` and store paths only. |
| Image performance | `expo-image` for caching/transition, `expo-image-manipulator` for compression, two-tier (full + thumb) storage, `<SmartThumb>` for fallback. |
| Full-screen image viewer cross-platform | DIY with `gesture-handler` + `reanimated`; avoid `react-native-image-viewing` (no web build). |
| Long lists | `SectionList` with sticky headers + alphabet rail + virtualisation (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`). |
| `FlatList numColumns` toggle | Always change the `key` prop when `numColumns` changes — RN refuses to update it in place. |
| Audit trails | `editHistory: EditLogEntry[]` on the parent record; every mutation appends one entry; UI renders newest-first. |
| EAS Build | `eas.json` with `preview` (APK) and `production` (AAB) profiles. Bundle id, permissions, usage strings already in `app.json`. |
| Storage capacity sanity | Two-tier (AsyncStorage text ≤ 6 MB, FileSystem photos ~ phone storage). Migrate to SQLite at ~2,000 records. |
