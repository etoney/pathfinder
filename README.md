# Pathfinder Scales & Chords

Scales, chords and charts for guitar and bass. By Castle Danger Music Company.

Built with Expo (React Native) for iOS first (TestFlight), Android later.

```bash
npm install
npm start            # Expo dev server (press i for the iOS simulator, w for the browser)
npm test             # music theory unit tests
npm run typecheck
npm run lint
npm run wordpress    # web version as a WordPress plugin: dist/pathfinder-app-<version>.zip
```

- Build plan and milestones: [docs/PLAN.md](docs/PLAN.md)
- Web version and its WordPress plugin: [docs/WORDPRESS.md](docs/WORDPRESS.md)
- Getting builds onto TestFlight: [docs/TESTFLIGHT.md](docs/TESTFLIGHT.md)

The music engine lives in `src/theory` and has no UI code, so it can be tested on its own.

© Castle Danger Music Company. All rights reserved.
