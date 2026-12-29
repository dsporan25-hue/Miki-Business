# Firebase & Android APK Setup Guide — Milk Business হিসাব

Developer: **Poran Studio**

## 1. Provisioned Firebase Configuration (Web / PWA)
- **Project ID:** `laughing-oven-wbcxw`
- **Firestore Database ID:** `ai-studio-93cebaed-0186-4bec-8a4d-093f2bf921b5`
- **Auth Domain:** `laughing-oven-wbcxw.firebaseapp.com`
- **Config File:** `/firebase-applet-config.json` (automatically wired into `src/services/firebase.ts`)
- **Security Rules:** `/firestore.rules` (deployed to Firestore and linted with `@firebase/eslint-plugin-security-rules`)
- **Schema Blueprint:** `/firebase-blueprint.json`

### Firestore Data Structure
```text
users/{userId}                         # Owner profile (email, displayName, photoURL)
users/{userId}/config/settings         # Business name, default milk price, daily targets, theme, custom categories
users/{userId}/customers/{customerId}  # Registered customers
users/{userId}/milkSales/{saleId}      # Individual milk sale entries
users/{userId}/customerPayments/{id}   # Customer payment entries
users/{userId}/expenses/{expenseId}    # Market expenses & animal feed purchases
users/{userId}/dailyTargets/{id}       # Date-specific target overrides
```

> Please review and further test `firestore.rules` against your real user flows before sharing broadly.

## 2. Offline-First & Google Sign-In
- Cloud Firestore uses `persistentLocalCache` + `persistentMultipleTabManager()`.
- Mutations are saved immediately to `localStorage` under the active user workspace and queued in `pendingOps`.
- When online and signed in with Google (`signInWithPopup`), pending writes are pushed, then cloud data is merged by newest `clientUpdatedAtMs` so older local data never overwrites newer cloud records.
- Users without internet or before signing in can use **অফলাইন / লোকাল মোড** honestly stored on-device and export/restore JSON backups from Settings.

## 3. Native Android APK & AAB via GitHub Actions
An automated workflow is provided at `.github/workflows/android-apk.yml`.
This AI Studio environment builds and serves the web/PWA app; the actual signed `.apk` and `.aab` binaries are generated when you push this repository to GitHub.

### Dynamic Versioning & Build Numbers
- **Version Name (`versionName`):** Taken from the git release tag (e.g., `v1.0.1` → `1.0.1`) or `package.json` `version`.
- **Build Number (`versionCode`):** Automatically driven by `GITHUB_RUN_NUMBER` in GitHub Actions.
- Both values are injected into the web UI (`VITE_APP_VERSION`, `VITE_APP_BUILD_NUMBER`) and patched into `android/app/build.gradle`.

### In-App APK Update (GitHub Releases)
- The app queries `https://api.github.com/repos/{owner}/{repo}/releases/latest` only when online and a valid repository slug is configured (via `VITE_GITHUB_REPO` during CI build or inside Profile Menu → অ্যাপ আপডেট).
- The red update notification badge appears **strictly** when a newer semantic version exists than the currently installed version.
- Downloading an APK always presents an explicit in-app safe Android install confirmation modal first.

### Required GitHub Secrets (Repository → Settings → Secrets and variables → Actions)
For a **signed release APK & AAB** and native Android Firebase integration:
1. `GOOGLE_SERVICES_JSON_B64`: Base64-encoded `google-services.json` downloaded from Firebase Console → Project Settings → Add Android app (`com.poranstudio.milkbusinesshisab`).
2. `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` release keystore file.
3. `ANDROID_KEYSTORE_PASSWORD`: Keystore password.
4. `ANDROID_KEY_ALIAS`: Signing key alias.
5. `ANDROID_KEY_PASSWORD`: Signing key password.

If signing secrets are omitted, the workflow safely builds debug APK & AAB artifacts.

### How to Create a Release APK & AAB
```bash
git tag v1.0.1
git push origin v1.0.1
```
The GitHub Action will run unit tests, type-check, build, package Android via Capacitor, upload both APK & AAB artifacts, and attach them to the GitHub Release.

### Running Tests Locally
```bash
npx tsx --test src/utils/accounting.test.ts src/utils/semver.test.ts
npm run lint
npm run build
```
