/**
 * Makes the App Store screenshots: the app itself, in a browser at the sizes Apple asks for, each under a headline.
 *   EXPO_OFFLINE=1 npx expo export --platform web --output-dir /tmp/pathfinder-web
 *   node tool/appstore/screenshots.mjs /tmp/pathfinder-web dist/appstore
 * Needs Playwright with Chromium (installed globally is fine: NODE_PATH="$(npm root -g)"); it isn't a dependency of the app.
 * Sizes: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
 */
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [web, out] = process.argv.slice(2).map((p) => path.resolve(p));
const fontsDir = path.resolve(import.meta.dirname, '../../node_modules/@expo-google-fonts');

const DEVICES = [
  { id: 'iphone-6.9', width: 440, height: 956, scale: 3 }, // 1320 x 2868
  { id: 'iphone-6.3', width: 402, height: 874, scale: 3 }, // 1206 x 2622
  { id: 'ipad-13', width: 1376, height: 1032, scale: 2 }, // 2752 x 2064
];

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const fret = (page, string, at) => button(page, `String ${string}, ${at ? `fret ${at}` : 'open'}`).click();

/** settings: on top of the app's defaults (A minor, 6-string guitar). */
const SCENES = [
  { id: '1-scales', text: 'Learn every scale, shape by shape', go: 'scales', act: async (p) => {
    await button(p, 'CAGED').click();
  } },
  { id: '2-chords', text: 'Find the shapes of any chord', go: 'chords' },
  { id: '3-tap', text: 'Tap the notes, get the chord name', go: 'tap', act: async (p) => {
    for (const [s, f] of [[5, 3], [4, 2], [3, 0], [2, 3], [1, 0]]) await fret(p, s, f);
  } },
  { id: '4-charts', text: 'Build, play and share chord charts', go: 'scales', act: async (p) => {
    for (const c of ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em']) await button(p, `Add ${c} to chart`).click();
    await p.getByRole('tab', { name: 'Charts' }).click();
    await p.getByPlaceholder('My chart').fill('Castle Nights');
    await p.evaluate(() => document.activeElement?.blur());
    await p.waitForTimeout(6000); // the "added" message goes away
  } },
  { id: '5-custom', text: 'Make and save your own shapes', go: 'scales', act: async (p) => {
    await button(p, 'Custom').click();
    for (const [s, f] of [[6, 5], [5, 3], [5, 5], [4, 2], [4, 5], [3, 2], [3, 5], [2, 3], [2, 5], [1, 3], [1, 5]]) await fret(p, s, f);
    await p.getByLabel('Shape name').fill('My solo box');
    await p.evaluate(() => document.activeElement?.blur());
  } },
  { id: '6-bass', text: 'Play bass? 4, 5 and 6 strings too', go: 'scales', settings: { inst: 'b5', root: 4, scale: 10 } },
  { id: '7-home', text: 'One key for everything you play', go: '' },
];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = url.startsWith('/_fonts/') ? path.join(fontsDir, url.slice(8)) : path.join(web, url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(web, 'index.html');
  res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
  res.setHeader('access-control-allow-origin', '*'); // the headline's font
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;

/** The headline over the app, in the app's own look. */
const poster = (d, text, shot) => {
  const pad = d.width > 1000;
  const top = Math.round(d.height * (pad ? 0.13 : 0.15));
  const h = d.height - top - Math.round(d.height * 0.03);
  const w = Math.round((h * d.width) / d.height);
  return `<!doctype html><style>
    @font-face { font-family: Cinzel; src: url(${origin}/_fonts/cinzel/700Bold/Cinzel_700Bold.ttf); }
    * { margin: 0; box-sizing: border-box; }
    body { width: ${d.width}px; height: ${d.height}px; overflow: hidden; background: radial-gradient(120% 55% at 50% 0, #143a9c, #0a1a4a 45%, #04060e); }
    h1 { height: ${top}px; padding: 0 ${pad ? 90 : 26}px; display: flex; align-items: center; justify-content: center; text-align: center; text-wrap: balance;
      font: 700 ${pad ? 54 : Math.round(d.width * 0.073)}px/1.2 Cinzel; color: #eef4ff; text-shadow: 0 0 22px rgba(59,130,246,.9); }
    img { display: block; margin: 0 auto; width: ${w}px; height: ${h}px; border-radius: ${pad ? 26 : 34}px; border: ${pad ? 3 : 2}px solid #3b82f6; box-shadow: 0 0 36px rgba(59,130,246,.55); }
  </style><h1>${text}</h1><img src="data:image/png;base64,${shot.toString('base64')}">`;
};

const browser = await chromium.launch();
async function make(d, scene) {
  const context = await browser.newContext({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: d.scale });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (scene.settings) await page.addInitScript((s) => localStorage.setItem('pathfinder.state.v1', s), JSON.stringify({ settings: scene.settings }));
  await page.goto(`${origin}/${scene.go}`);
  await page.waitForTimeout(3000); // the launch card
  await scene.act?.(page);
  await page.waitForTimeout(500);
  const shot = await page.screenshot();
  const frame = await context.newPage();
  await frame.setContent(poster(d, scene.text, shot));
  await frame.evaluate(() => document.fonts.ready);
  const file = path.join(out, d.id, `${scene.id}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await frame.screenshot({ path: file });
  await context.close();
  if (errors.length) throw new Error(`${d.id} ${scene.id}: ${errors.join('; ')}`);
}
try {
  for (const scene of SCENES) await Promise.all(DEVICES.map((d) => make(d, scene)));
} finally {
  await browser.close();
  server.close();
}
