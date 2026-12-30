// Build the single-file Client module consumed by DSH's __ModuleLoader__.
// Run with any Node >= 18:  node scripts/build.mjs
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (relative) => readFileSync(join(root, relative), 'utf8');

const pkg = JSON.parse(read('package.json'));
const template = read('src/client.template.js');
const css = read('src/theme.css');
const tokenPairs = JSON.parse(read('src/tokens.json'));

const fonts = {
  sans: { family: 'Claude Atelier Sans', file: 'fonts/InterVariable.woff2', weight: '100 900', style: 'normal', mime: 'font/woff2' },
  serif: { family: 'Claude Atelier Serif', file: 'fonts/NotoSerifVariable.woff2', weight: '100 900', style: 'normal', mime: 'font/woff2' },
  mono: { family: 'Claude Atelier Mono', file: 'fonts/JetBrainsMonoVariable.woff2', weight: '100 800', style: 'normal', mime: 'font/woff2' },
};
const fontData = {};
for (const [role, font] of Object.entries(fonts)) {
  const path = join(root, font.file);
  if (!existsSync(path)) throw new Error('Missing licensed font asset: ' + font.file);
  fontData[role] = {
    family: font.family,
    weight: font.weight,
    style: font.style,
    mime: font.mime,
    data: readFileSync(path).toString('base64'),
  };
}

// Fail rather than silently publishing a half-built skin.
const pairs = Object.entries(tokenPairs);
if (pairs.length < 100) throw new Error('Palette unexpectedly small: ' + pairs.length);
for (const [name, pair] of pairs) {
  if (!name.startsWith('--') || !Array.isArray(pair) || pair.length !== 2 || pair.some((value) => typeof value !== 'string' || !value)) {
    throw new Error('Bad palette pair for ' + name);
  }
}
if (css.includes('__ATELIER_') || /__ATELIER_[A-Z_]+__/.test(css)) throw new Error('Unresolved CSS placeholder');

let out = template
  .replace('__ATELIER_CSS__', JSON.stringify(css))
  .replace('__ATELIER_TOKENS__', JSON.stringify(Object.fromEntries(pairs)))
  .replace('__ATELIER_FONT_DATA__', JSON.stringify(fontData));

if (/__ATELIER_[A-Z_]+__/.test(out)) throw new Error('Unresolved build placeholder');
out = '/* Claude Desktop Atelier / Claude Atelier ' + pkg.version + ' — GENERATED from src/client.template.js; do not edit directly. */\n' + out;
writeFileSync(join(root, 'client.js'), out);
const bytes = statSync(join(root, 'client.js')).size;
console.log('built client.js:', bytes, 'bytes;', pairs.length, 'palette pairs;', Object.keys(fontData).length, 'embedded OFL fonts');
