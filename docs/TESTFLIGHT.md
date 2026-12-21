# Getting Pathfinder onto TestFlight

The app is written with **Expo**, a free, open-source toolkit for React Native (the same code runs on
iPhone and, later, Android). Expo is only the framework the code is written in. You can build and upload
it in either of two ways:

- **A. With Xcode on your Mac, the way you shipped your first app.** No Expo account needed.
- **B. In Expo's cloud (EAS)**, if you'd rather not use Xcode, or want builds from a GitHub button.

## Decide before the first build

- **Bundle ID**: the app is set to `com.castledangermusic.pathfinder` (in `app.json`). It can never be
  changed after the first upload, so change it now if you want something else.
- **Name on the home screen**: `Pathfinder` (full name "Pathfinder Scales & Chords" goes on the store listing).
  The App Store name must be unique; "Pathfinder" alone is likely taken, and Paizo holds a "Pathfinder"
  trademark for games, so check before the public launch. TestFlight testing is fine meanwhile.

## A. Build with Xcode (no Expo account)

```bash
git clone https://github.com/etoney/pathfinder.git
cd pathfinder
npm install
npx expo prebuild --platform ios   # generates the ios/ Xcode project from app.json
cd ios && pod install && cd ..       # usually run by prebuild already
open ios/Pathfinder.xcworkspace
```

In Xcode: pick your team under Signing & Capabilities, set the build number, then
**Product → Archive → Distribute App → App Store Connect → Upload**. It shows up in TestFlight as usual.

`ios/` is generated, so it is not committed. After pulling new code, run `npx expo prebuild --platform ios --clean`
again before archiving.

## B. Build in Expo's cloud (EAS)

### What you need (one time)

| What | Cost | Where |
| --- | --- | --- |
| Apple Developer Program membership (you already have one) | $99 / year | https://developer.apple.com/programs/enroll/ |
| Expo account | free tier is enough to start | https://expo.dev/signup |
| Node.js 20 or newer on your computer | free | https://nodejs.org |

### First EAS build (about 30 minutes, plus build time)

```bash
git clone https://github.com/etoney/pathfinder.git
cd pathfinder
npm install
npx eas-cli@latest login            # your Expo account
npx eas-cli@latest init             # links the project to Expo; commit the projectId it adds to app.json
npx eas-cli@latest build --platform ios --profile production
```

During `eas build` it asks to log in to your **Apple Developer** account. Say yes and let it create
the distribution certificate and provisioning profile for you; they are stored on EAS so you never
handle them.

When the build finishes (15-30 minutes in the queue on the free tier), send it to TestFlight:

```bash
npx eas-cli@latest submit --platform ios --latest
```

The first submit creates the app in App Store Connect and asks to create an **App Store Connect API
key**; say yes. That key is what lets later builds upload without you.

## Testers

In App Store Connect → your app → **TestFlight**:

- **Internal testers** (up to 100 people on your developer team): add them and they can install as soon
  as the build finishes processing (usually 5-15 minutes). No review.
- **External testers** (up to 10,000, by email or a public link): the first build needs a short Beta App
  Review (usually under a day). You will need a contact email and a one-line "what to test" note.

Testers install the free **TestFlight** app from the App Store and open the invite.

## Later builds from a GitHub button (EAS only)

1. Create a token at https://expo.dev/settings/access-tokens.
2. In GitHub → `etoney/pathfinder` → Settings → Secrets and variables → Actions, add it as
   **`EXPO_TOKEN`**.
3. Actions tab → **TestFlight** → *Run workflow*. It runs the tests, builds on EAS and submits to
   TestFlight. Build numbers go up automatically.

## Android later

Nothing in the code is iOS-only. When you want Android: a Google Play developer account ($25 once), then
`npx eas-cli@latest build --platform android` and `eas submit --platform android`.
