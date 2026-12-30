# Web version (WordPress plugin)

The web version is the phone app itself, built for the browser and wrapped in a plugin.

## Install or update

1. Run `npm run wordpress`, or download `wordpress-plugin` from the latest CI run on GitHub (unzip that download once: the plugin is the `pathfinder-app-<version>.zip` inside).
2. In WordPress: Plugins > Add New > Upload Plugin, choose the zip, then Activate. For an update choose "Replace current with uploaded".

Raise `version` in `package.json` for each release, as the plugin takes its version from there.

## Use

- Full page: `/pathfinder-app/`. Each page has its own address, such as `/pathfinder-app/scales`.
- Inside a page: `[pathfinder]`. Options: `height="860"` (the most it gets, in pixels) and `link="no"` (hides "Open full screen").

Nothing is sent to the server: settings and charts stay in the visitor's own browser.

A computer or tablet window gets the same big layouts as the iPad app (`src/ui/layout.ts`).

## What differs from the phone app

- A wide window shows the whole neck, all seven key chords in a row, and the big chord beside its shapes (`src/ui/layout.ts`).
- Browsers can't turn a phone, so the Full neck button is a hint to turn it by hand.
- The full page has a "Back to the site" bar on top (`src/components/SiteBar.tsx`). It returns to the page the visitor came from, or to the front page. It is hidden inside a page and on the sideways full neck.
- Sound uses Web Audio (`src/audio/webPlayer.ts`): loops have no gap, and the loop after a count-in also starts on iPhones.
- Share PDF opens the share sheet on phones and downloads on computers. There is no Haptics setting.

## How it is put together

`tool/wordpress/build.mjs` exports the app and replaces the addresses Expo writes into the code with two globals. `wordpress/pathfinder-app/pathfinder-app.php` fills them in when it serves the page, so the plugin works on any site.
