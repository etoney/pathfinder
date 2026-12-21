# Getting Pathfinder onto TestFlight

The app is built with Expo (React Native). Expo's cloud service, **EAS**, builds the iOS app on Apple
hardware and uploads it to App Store Connect, so **you do not need a Mac or Xcode**. Any computer with
Node.js works (Mac, Windows or Linux), and once the first build is done you can trigger later builds
from GitHub without a computer at all.

## What you need (one time)

| What | Cost | Where |
| --- | --- | --- |
| Apple Developer Program membership | $99 / year | https://developer.apple.com/programs/enroll/ |
| Expo account | free tier is enough to start | https://expo.dev/signup |
| Node.js 20 or newer on your computer | free | https://nodejs.org |

Notes on the Apple membership:

- Enrolling as an **individual** is fastest (often same day). Enrolling as **Castle Danger Music Company**
  shows the company as the seller on the App Store, but Apple needs a D-U-N-S number and checks the
  business, which can take a week or more.
- Turn on two-factor authentication for your Apple ID; Apple requires it.

## Decide before the first build

- **Bundle ID**: the app is set to `com.castledangermusic.pathfinder` (in `app.json`). It can never be
  changed after the first upload, so change it now if you want something else.
- **Name on the home screen**: `Pathfinder` (full name "Pathfinder Scales & Chords" goes on the store listing).
  The App Store name must be unique; "Pathfinder" alone is likely taken, and Paizo holds a "Pathfinder"
  trademark for games, so check before the public launch. TestFlight testing is fine meanwhile.

## First build (about 30 minutes of your time, plus build time)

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

## Later builds, from GitHub

1. Create a token at https://expo.dev/settings/access-tokens.
2. In GitHub → `etoney/pathfinder` → Settings → Secrets and variables → Actions, add it as
   **`EXPO_TOKEN`**.
3. Actions tab → **TestFlight** → *Run workflow*. It runs the tests, builds on EAS and submits to
   TestFlight. Build numbers go up automatically.

## Android later

Nothing in the code is iOS-only. When you want Android: a Google Play developer account ($25 once), then
`npx eas-cli@latest build --platform android` and `eas submit --platform android`.
