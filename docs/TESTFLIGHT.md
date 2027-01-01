# Getting Pathfinder onto TestFlight

Same setup as Tempus Tuner: every push to `main` builds the app on a GitHub Mac, signs it with your Apple
Developer account and uploads it to TestFlight (`.github/workflows/testflight.yml`). You don't need a Mac,
Xcode or an Expo account.

The app is written with Expo (React Native) instead of Flutter. The workflow runs `npx expo prebuild`,
which writes the Xcode project from `app.json`. That's the same job `tool/setup_platforms.sh` does in
Tempus Tuner. After that the archive, signing and upload steps are the same as Tempus Tuner's.

## One-time setup

1. **Register the app.** In [App Store Connect](https://appstoreconnect.apple.com) choose **Apps ▸ + ▸ New App**:
   platform iOS, name **Pathfinder Scales & Chords**, language English, bundle ID
   **com.castledangermusic.pathfinder** (if it isn't in the list, register it first at developer.apple.com ▸
   Identifiers ▸ + ▸ App IDs), SKU `pathfinder`.
   The App Store name must be unique. If it's taken, try a variant such as "Pathfinder: Scales & Chords".
   Before the public launch, check the "Pathfinder" trademark too (Paizo uses it for games).
2. **API key.** You can reuse the App Store Connect API key you made for Tempus Tuner (Admin access) if you
   still have its `.p8` file. If not, create a new one: App Store Connect ▸ **Users and Access ▸ Integrations ▸
   App Store Connect API ▸ Team Keys ▸ +**, Access **Admin**, download the `.p8` (only downloadable once), note
   the **Key ID** and the **Issuer ID**.
3. **Add the same four secrets** in this repo, because GitHub secrets don't carry over between repos:
   **Settings ▸ Secrets and variables ▸ Actions ▸ New repository secret**:
   - `APPLE_TEAM_ID`: the Team ID (developer.apple.com ▸ Account ▸ Membership details)
   - `ASC_KEY_ID`: the Key ID
   - `ASC_ISSUER_ID`: the Issuer ID
   - `ASC_KEY_P8`: open the `.p8` file in TextEdit and paste everything, including the BEGIN/END lines
4. **Run it.** GitHub ▸ **Actions ▸ TestFlight ▸ Run workflow**. About 20-30 minutes later the build appears in
   App Store Connect ▸ TestFlight. After that it runs by itself on every push to `main`.
5. **Testers.** App Store Connect ▸ your app ▸ **TestFlight ▸ Internal Testing ▸ +**, create a group, add your
   Apple ID. New builds then arrive in the TestFlight app automatically.

The build number is the workflow's run number, so it always goes up.

## iPad

The same build runs on iPhone and iPad. TestFlight on an iPad offers it with the same Apple ID. The iPad app turns
freely and works in any window size, next to other apps too, so pages must fit from about 320 to 1376 points wide.
`src/ui/layout.ts` decides when a page gets its big layout. The App Store listing also needs iPad screenshots.

## App Store

- The version people see is `version` in `app.json`. Raise it for every App Store release; the build number takes care of itself.
- Screenshots: `tool/appstore/screenshots.mjs` makes the whole set, for iPhone and iPad, from the web export of the same code.
- `app.json` turns off background audio (the sound stops when the app is left, and Apple rejects apps that ask for it without using it).
  It keeps a microphone text, because Apple checks for one when a library can record, even if the app never does.
- `privacyManifests` in `app.json` repeats what the libraries declare. Update it, and the privacy policy page, if the app ever collects data.

## Other ways to build (optional)

- **Xcode on a Mac:** `npm install`, `npx expo prebuild --platform ios`, open `ios/Pathfinder.xcworkspace`,
  then Product ▸ Archive ▸ Distribute App.
- **Expo's cloud (EAS):** `npx eas-cli build --platform ios` needs a free Expo account. `eas.json` is set up
  for it. The GitHub route above doesn't need any of this.

## Android later

Nothing in the code is iOS-only. When you want Android, the same `expo prebuild --platform android` step
makes the Android project, and a workflow like Tempus Tuner's `android-release.yml` can build it.
