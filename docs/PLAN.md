# Pathfinder Scales & Chords: build plan

Phone-first guitar and bass app by Castle Danger Music Company. The clickable prototype (design canvas
"Scale Explorer app prototype", first artboard "Castle Danger design (main)") is the source of truth for
behaviour and look.

## Stack

- **Expo SDK 58 / React Native**, TypeScript, Expo Router. One codebase for iOS now and Android later.
- TestFlight via GitHub Actions on a macOS runner (`expo prebuild` + xcodebuild + App Store Connect API key), same as Tempus Tuner. No Expo account or Mac needed. See [TESTFLIGHT.md](TESTFLIGHT.md).
- `react-native-svg` for the neck and chord charts, `expo-haptics`, `expo-audio`, AsyncStorage for
  settings and the progression.

## Layout

```
src/theory/      music engine, ported 1:1 from the prototype (no UI code)
src/app/         screens (Expo Router): index (Home), scales, chords, progressions, more (Settings)
src/components/  Fretboard, ChordChart, ChordCard, ScreenHeader, TabBar, KeySheet, LaunchScreen
src/ui/          theme tokens (Neon Gothic), shared controls
src/state/       app state + persistence
```

The theory engine was checked against the prototype's own JavaScript on 55,000 cases (every key and scale,
all 68 dictionary chords in 12 keys with slash basses, every builder combination, all instruments and
tunings, scale positions, the neck chord namer, finger numbers) with zero differences. The unit tests in
`src/theory/__tests__` pin the important cases (Bdim = x2343x, C-shape at frets 0-3, every chord has a shape).

## Milestones

**M1: foundation (this PR)**
- Project, icons, splash, neon theme, 5-tab bar, back = previous page.
- Home (crest, byline, chrome title, current key card, tiles), launch card.
- Scales: scale type + root, All notes / CAGED / 3nps pills, horizontal neck, key triads (easiest shape) → opens Chords.
- Chords: Key chords | Dictionary, Triads/7ths/9ths, All shapes | CAGED shapes, big chart with shape stepper,
  voicing grid, + Add on every chart. Dictionary builder: Root | Quality | 7th | Add | Alter | Bass.
- Progressions: key, tempo, title, progression strip (select, move, insert after, remove, clear),
  neck chord finder (tap one note per string, name, + Add exact shape; tapped notes stay), add from key + borrowed.
- Settings: instrument (guitar 6/7/8, bass 4/5/6), tunings, scale display, chord chart display, lefty, haptics, About.
- CI (typecheck, lint, tests, web bundle) and a TestFlight workflow.

**M2: sound**
- Plucked-string synth (Karplus-Strong like the prototype) rendered to audio buffers, offline.
- Single-note taps on the neck sound; chords only from play buttons (never on tap/add); Play scale;
  progression loop playback at the tempo.

**M3: sharing and polish**
- Share PDF chord chart in Chord Wizard's layout (share sheet).
- Landscape full-neck view, drag-to-reorder, saved progressions and favourites.
- Accessibility pass (VoiceOver labels on every dot), Dynamic Type, iPad layout check.

**M4: store**
- App Store listing (name check, screenshots, privacy "no data collected"), Android build.

## Open questions for Emil

- Bundle ID `com.castledangermusic.pathfinder` OK? It cannot change after the first upload.
- A high-resolution crest (1024 px or vector) for the app icon; the current icon is upscaled from 220 px.
