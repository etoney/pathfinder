/**
 * Builds the WordPress plugin: npm run wordpress  ->  dist/pathfinder-app-<version>.zip
 *
 * Exports the web app, then makes it independent of where it is installed. Expo writes addresses into the
 * code at build time; here they become two globals, which the plugin fills in when it serves the page:
 * __PF_FILES__ (address of the app folder) and __PF_BASE__ (path of the app's pages).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = '/pathfinder-app';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'dist/wordpress');
const plugin = path.join(out, 'pathfinder-app');
const app = path.join(plugin, 'app');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
mkdirSync(plugin, { recursive: true });
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', app], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PATHFINDER_BASE_URL: BASE },
});

/* Some hosts and backup tools skip every folder called node_modules. */
renameSync(path.join(app, 'assets/node_modules'), path.join(app, 'assets/vendor'));

const count = { files: 0, base: 0 };
const scripts = path.join(app, '_expo/static/js/web');
for (const name of readdirSync(scripts)) {
  const file = path.join(scripts, name);
  const code = readFileSync(file, 'utf8')
    .replaceAll(`"${BASE}/assets/node_modules/`, `"${BASE}/assets/vendor/`)
    .replace(new RegExp(`"${BASE}(/(?:assets|_expo)/)`, 'g'), (_, rest) => { count.files++; return `__PF_FILES__+"${rest}`; })
    /* The copy of app.json inside the app; nothing reads the address from it. */
    .replaceAll(`,\\"baseUrl\\":\\"${BASE}\\"`, '')
    .replaceAll(`"${BASE}"`, () => { count.base++; return '__PF_BASE__'; });
  if (code.includes(BASE)) throw new Error(`${name} still holds a fixed address. Look for ${BASE} in it.`);
  writeFileSync(file, code);
}
if (!count.files || !count.base) throw new Error(`Expo changed how it writes addresses: ${JSON.stringify(count)}`);

const page = path.join(app, 'index.html');
const html = readFileSync(page, 'utf8')
  .replace('</title>', ' Scales &amp; Chords | Castle Danger Music Company</title>')
  .replace('</head>', '<script>window.__PF_FILES__="%%FILES%%";window.__PF_BASE__="%%BASE%%";</script></head>')
  .replaceAll(`"${BASE}/`, '"%%ASSETS%%/');
if (html.includes(BASE)) throw new Error('index.html still holds a fixed address.');
writeFileSync(page, html);

cpSync(path.join(root, 'wordpress/pathfinder-app'), plugin, { recursive: true });
cpSync(path.join(root, 'assets/sounds/LICENSE.txt'), path.join(app, 'assets/sounds-LICENSE.txt'));
const php = path.join(plugin, 'pathfinder-app.php');
writeFileSync(php, readFileSync(php, 'utf8').replace('%%VERSION%%', version));

const zip = path.join(root, `dist/pathfinder-app-${version}.zip`);
rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, 'pathfinder-app'], { cwd: out });
console.log(`\n${path.relative(root, zip)}`, count);
