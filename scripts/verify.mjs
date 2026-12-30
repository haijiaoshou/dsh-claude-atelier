// Zero-dependency static verification for Claude Desktop Atelier 3.0.1.
// Run: node scripts/verify.mjs
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (relative) => readFileSync(join(root, relative), 'utf8');
const json = (relative) => JSON.parse(read(relative));
const failures = [];
const assert = (condition, message) => { if (!condition) { failures.push(message); console.log('  FAIL ' + message); } };
const pass = (message) => console.log('  ok   ' + message);

const pkg = json('package.json');
const client = read('client.js');
const template = read('src/client.template.js');
const host = read('index.js');
const css = read('src/theme.css');
const tokens = json('src/tokens.json');
const compat = json('compat/dsh.json');
const en = json('locale/en.json');
const zh = json('locale/zh.json');

// Manifest and identity.
assert(pkg.name === 'dsh-claude-atelier', 'package name stays dsh-claude-atelier (upgrades keep the same plugin id)');
assert(pkg.version === '3.0.1', 'version is 3.0.1');
assert(pkg.type === 'module', 'package is ESM');
assert(pkg.exports['./client'] === './client.js', 'exports ./client');
assert(pkg.exports['./icon'] === './icon.svg', 'exports ./icon');
assert(pkg.dsh.bundle.patch === './cordis.patch.yml', 'DSH bundle patch declared');
assert(pkg.dsh.client.platform === 'web' && pkg.dsh.client.immediately === true, 'DSH client is web + immediate');
assert(pkg.engines.dsh === '>=0.3.0-rc.5 <0.5.0', 'engine range is bounded to the verified 0.3-0.4 lines');
assert(pkg.scripts.prepack === 'node scripts/build.mjs && node scripts/verify.mjs', 'prepack builds and verifies before packaging');
assert(en.meta.title && zh.meta.title && en.meta.title !== zh.meta.title, 'localized titles differ');
assert(/Sonnet 5\.6/.test(en.meta.description) && /Sonnet 5\.6/.test(zh.meta.description), 'localized descriptions name Sonnet 5.6');
assert(/288px/.test(en.meta.description) && /288px/.test(zh.meta.description), 'localized descriptions name the measured 288px sidebar');
assert(/Pro/.test(en.meta.description) && /Pro/.test(zh.meta.description), 'localized descriptions name the display-only Pro suffix');
assert(/account|账号/.test(en.meta.description) && /account|账号/.test(zh.meta.description), 'localized descriptions mention the account-menu language switch');
assert(en.meta.detail === 'docs/DETAIL.md' && zh.meta.detail === 'docs/DETAIL.zh.md', 'localized meta.detail points to the English and Chinese overview documents');
pass('manifest, bounded engine range, localized metadata and overview declarations');

// Runtime/source/documentation files actually shipped.
const required = [
  'index.js', 'client.js', 'cordis.patch.yml', 'locale/en.json', 'locale/zh.json', 'icon.svg',
  'README.md', 'README.en.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'CHANGELOG.md',
  'docs/安装与一键升级说明书.md', 'docs/DETAIL.md', 'docs/DETAIL.zh.md',
  'docs/screenshots/landing-dark.png',
  'assets/icon-256.png', 'screenshots.json',
  'scripts/build.mjs', 'scripts/verify.mjs', 'scripts/upgrade-match.ps1', 'scripts/upgrade-match.cmd', 'scripts/install-skin.cmd', 'scripts/install-skin.ps1',
  '安装皮肤.cmd', '一键升级匹配.cmd', 'compat/dsh.json', 'updater/sources.json',
  'src/client.template.js', 'src/theme.css', 'src/tokens.json',
  'fonts/InterVariable.woff2', 'fonts/NotoSerifVariable.woff2', 'fonts/JetBrainsMonoVariable.woff2', 'fonts/OFL.txt',
];
for (const relative of required) assert(existsSync(join(root, relative)) && statSync(join(root, relative)).size > 0, 'missing or empty ' + relative);
pass('runtime, source, fonts, upgrade scripts and localized documentation present');

// Host safety and public client contracts. The Host only owns a local
// owner-authenticated file updater; it never touches models or the network.
assert(!/ctx\.llm|ctx\.tools|modelSelection|llm-deepseek|node:http|node:https|node:net|child_process|https?:\/\//.test(host), 'Host touches no model, network client or subprocess');
assert(host.includes("inject = ['webServer']") && host.includes("ENDPOINT = '/claude-atelier/upgrade'"), 'Host registers only its dedicated DSH webServer route');
assert(host.includes("auth: 'required'") && host.includes("peer?.principal.kind !== 'owner'") && host.includes("x-claude-atelier-upgrade"), 'Host route is owner-only and requires the local AJAX header');
assert(host.includes('copyTree') && host.includes('skins-backup') && host.includes('applyUpgrade'), 'Host provides backup + main-file copy for in-app one-click upgrade');
assert(client.includes("id: 'dsh-claude-atelier'"), 'client loader id');
assert(client.includes("inject: ['slots', 'theme', 'locale']"), 'only public Client services injected');
assert(client.includes('ctx.theme.overrideTokens'), 'palette uses public overrideTokens layer');
assert(client.includes('ctx.locale.setLocale(id)'), 'language switch uses public locale service');
assert(client.includes('conversation.input.model.label'), 'model alias uses public model.label slot');
assert(!template.includes("register('sidebar.footer.action'"), 'old sidebar footer language toggle is not registered');
assert(template.includes('data-cl-account-menu') && template.includes('cl-account-language') && template.includes('_5Qcc8a_trigger'), 'account popup detection and injected language row present');
assert(template.includes('function accountIdentity()') && template.includes('function syncAccountIdentity()') && template.includes("avatar.setAttribute('data-cl-avatar-initial', identity.initial)"), 'greeting and avatar initial follow the signed-in DSH account');
assert(!/nodeValue\.replace|setText\(node, node\.nodeValue\.replace/.test(template), 'account text is displayed from the native account label without a hardcoded rewrite');
assert(template.includes("placeholderHome: 'How can I help you today?'") && template.includes("placeholderHome: '今天我能帮你做些什么？'"), 'bilingual Claude landing placeholder present');
assert(template.includes("accountIdentity().name") && template.includes('greeting()'), 'localized greeting reads the current native account name');
assert(css.includes('[data-cl-avatar-initial]::after') && css.includes('content: attr(data-cl-avatar-initial)'), 'avatar initial is derived from the current account');
assert(css.includes('.mP3x-q_frame[data-sidebar-collapsed]'), 'native collapsed-sidebar state is handled in CSS');
assert(client.includes("'Claude Sonnet 5.6'") && client.includes("'Claude Sonnet 5.6 Vision'"), 'Sonnet 5.6 display aliases present');
assert(!/Opus 5\.6|Sonnet 4\.6|Opus 4\.7/.test(client), 'stale Opus / 4.x display aliases removed from the client');
assert(!/Some features are unavailable|Open Verification Portal|Verification notice/.test(template + css + client), 'account-verification warning banner is deliberately not imitated');
assert((client.match(/\bfetch\s*\(/g) || []).length === 1 && template.includes("const UPGRADE_ENDPOINT = '/claude-atelier/upgrade';"), 'client has exactly one fetch: the local in-app upgrade endpoint');
assert(!/XMLHttpRequest|WebSocket\s*\(|https?:\/\/(?!www\.w3\.org)/.test(client), 'built client has no external URL, XHR or WebSocket');
assert(!/8788|8790|layout-probe|__CL_DEBUG_PROBE|__claudeDomDiag|DIAGNOSTIC BRIDGE|startDiagnosticBridge|collector\.log/.test(template + css + client), 'no development diagnostic / measurement bridge left in production');
assert(!/__ATELIER_[A-Z_]+__/.test(client), 'no unresolved build placeholders');
assert(!/ctx\.llm|ctx\.tools|modelSelection|subagents/i.test(template), 'client never touches model routing or tools');
assert(!/translateStatus|processStatusRegions/.test(template + css), 'running status uses no JS text substitution');
assert(css.includes('[class*="V4vHZW_runningContent"] > [class*="V4vHZW_runningText"]') && css.includes('display: none !important'), 'raw DSH running label is hidden visually by CSS');
assert(css.includes('content: "Claude 正在思考…"') && css.includes('content: "Claude is thinking…"'), 'branded running status is rendered by CSS pseudo-element in both locales');
assert(template.includes("if (parent.closest('[data-chat-running]')) continue;"), 'generic DOM wording pass leaves running region untouched');
assert(template.includes('makeUpgradePanel') && template.includes("register('plugins.bundle.settings'") && template.includes("'x-claude-atelier-upgrade': '1'"), 'in-app one-click upgrade is registered as a real plugins.bundle.settings contribution');
assert(!/decoratePluginDetail|data-cl-upgrade-page|data-cl-upgrade-keep|data-cl-upgrade-hide|data-cl-upgrade-panel/.test(template + css + client), 'native plugin details remain untouched; only the settings section is contributed');
assert(css.includes('.cl-update-section') && css.includes('.cl-update-button') && css.includes('--dsw-alias-button-primary-fill') && css.includes('--dsw-alias-border-l2'), 'update section uses native DSH layout tokens and controls');
pass('owner-only local updater; public slots; verification banner omitted; Sonnet display aliases; no network or diagnostics');

// Atelier 3 sidebar and home mapping.
assert(template.includes('cl-side-nav') && template.includes('NAV_ICONS') && ['search', 'projects', 'library', 'explore', 'plugins'].every((k) => template.includes("['" + k + "'")), 'Claude navigation rows and original icon set are present');
assert(template.includes('actionMap') && template.includes('nativePanel(0)') && template.includes('nativePanel(1)') && template.includes('GAkraW_searchButton') && template.includes('GAkraW_headerActions'), 'navigation rows call real DSH controls');
assert(template.includes('cl-topbar-extras') && template.includes('ICON_HAMBURGER') && template.includes('ICON_PANEL') && !template.includes('cl-mode-switch'), 'Claude topbar extras injected; decorative mode pill replaced by native menu buttons');
assert(template.includes('syncNativeCaptionMenu') && template.includes('data-windows-menu') && template.includes('cl-native-windows-menu-style') && template.includes('ICON_CHAT_MODE') && template.includes('ICON_CODE'), 'native Windows Application/Edit buttons are moved onto the Chat/Code icons');
assert(template.includes('cl-sidebar-reopen') && template.includes("aria-label") && template.includes('data-sidebar-toggle') && css.includes(':has(.mP3x-q_frame[data-sidebar-collapsed]) .cl-sidebar-reopen'), 'collapsed sidebar has a visible reopen button wired to the native toggle');
assert(template.includes('cl-suggestion') && template.includes('cl-view-all') && template.includes('cl-recents-more'), 'recents suggestion, View all and More wiring present');
assert(!template.includes('cl-try') && !template.includes('cl-beta') && !template.includes("tryNow:") && !template.includes("beta:") && !css.includes('.cl-try') && !css.includes('.cl-beta'), 'Try and Beta badges are fully removed');
assert(template.includes('cl-account-suffix') && template.includes('cl-apps-btn') && template.includes("planShort: 'Pro'") && (template.match(/planShort: 'Pro'/g) || []).length === 2, 'account suffix adds the display-only Pro label in both locales');
assert(!/cl-plan-pill|cl-plan-upgrade|Free plan/.test(template + css + client), 'home Free plan / Upgrade pill is fully removed');
assert(template.includes('listArea.lastElementChild !== viewAll') && template.includes('trigger.lastElementChild !== suffix'), 'injected recents/account nodes are re-anchored after React reorders children');
assert(template.includes('cl-voice-mic') && template.includes('cl-voice-wave') && template.includes('ICON_MIC'), 'voice decoration uses microphone + waveform');
assert(template.includes("data-cl-effort") && template.includes('Medium') && template.includes("data-cl-project") && template.includes("data-cl-mode"), 'footer display aliases for effort, project and permission are set');
pass('Claude sidebar recovery, native Application/Edit caption menus, Pro account, clean badges and reorder guards present');

// Palette integrity.
const entries = Object.entries(tokens);
assert(entries.length === 160, 'palette covers all 160 DSH tokens');
assert(entries.every(([key, pair]) => (key.startsWith('--dsw-') || key === '--ds-font-family-code') && Array.isArray(pair) && pair.length === 2 && pair.every((v) => typeof v === 'string' && v.length > 0)), 'every token has light and dark value');
assert(tokens['--dsw-alias-bg-base'][0] === '#faf9f5' && tokens['--dsw-alias-bg-base'][1] === '#181818', 'Claude canvas light/dark pair');
assert(tokens['--dsw-specific-sidebar-fill'][0] === '#f0eee6' && tokens['--dsw-specific-sidebar-fill'][1] === '#1f1f1f', 'Claude sidebar light/dark pair');
assert(tokens['--dsw-alias-button-info-fill'][0] === '#d97757', 'terracotta accent token');
assert(entries.every(([key]) => client.includes(JSON.stringify(key).slice(1, -1))), 'all palette keys are inlined in client.js');
pass(entries.length + ' measured Claude palette pairs complete in both color schemes');

// CSS sanity + measured design anchors.
let balance = 0;
for (const ch of css) { if (ch === '{') balance += 1; if (ch === '}') balance -= 1; if (balance < 0) break; }
assert(balance === 0, 'CSS braces are balanced');
assert(css.includes('body[data-claude-atelier]'), 'CSS is scoped through the plugin body marker');
assert(!/^@import\b/m.test(css), 'CSS has no external @import');
assert(css.includes('prefers-reduced-motion'), 'reduced motion respected');
for (const hook of [
  '--cl-sidebar-w: 288px', '--cl-main: #181818', '--cl-sidebar: #1f1f1f', '--cl-element: #404040', '--cl-composer: #303030',
  'grid-template-columns: var(--cl-sidebar-w)', 'cl-side-nav', 'wtg9ga_regionArea', 'wtg9ga_scrollArea',
  'cl-account-suffix', 'cl-apps-btn', 'cl-sidebar-reopen', 'cl-voice-decor', 'cl-account-language',
  'an3WzG_composerHero', 'width: 656px', 'height: 103px', 'WOwLGG_titleGroup', 'GRgSLq_card', 'GRgSLq_placeholder',
  'conversation.chat.flow', 'LOmM4q_userStack', '_0b_jRq_bubble', 'acoR2W_panel', '.cl-update-section', 'max-width: calc(100vw - var(--cl-sidebar-w) - 32px)'
]) assert(css.includes(hook), 'CSS design anchor missing: ' + hook);
assert(!/Zuoq9q_layer[^}]*display:\s*none/.test(css), 'landing layer is not hidden wholesale (only its canvas is)');
pass('CSS balanced, scoped, measured sidebar/composer/home geometry hooks present');

// Embedded fonts + license.
for (const [file, family] of [['fonts/InterVariable.woff2', 'Claude Atelier Sans'], ['fonts/NotoSerifVariable.woff2', 'Claude Atelier Serif'], ['fonts/JetBrainsMonoVariable.woff2', 'Claude Atelier Mono']]) {
  const b64 = readFileSync(join(root, file)).toString('base64');
  assert(client.includes(family), 'font family in client: ' + family);
  assert(client.includes(b64.slice(0, 2048)), 'embedded font payload: ' + file);
  assert(b64.length > 100000, 'font payload looks complete: ' + file);
}
const ofl = read('fonts/OFL.txt');
assert(ofl.includes('SIL OPEN FONT LICENSE Version 1.1') && ofl.includes('The Inter Project Authors') && ofl.includes('The Noto Project Authors') && ofl.includes('The JetBrains Mono Project Authors'), 'OFL notices cover exactly the embedded open-source fonts');
pass('three OFL fonts embedded with matching license');

// Compatibility manifest + updater.
assert(compat.schema === 1 && compat.skin === pkg.name && compat.skinVersion === pkg.version, 'compat manifest matches package identity and version');
assert(Array.isArray(compat.tested) && compat.tested.some((x) => x.dsh === '0.4.0-rc.2' && x.level === 'full'), 'compat manifest records the 3.0.1 live verification on DSH 0.4.0-rc.2');
assert(compat.tested.some((x) => x.dsh === '0.4.0-rc.1' && x.level === 'full'), 'compat history keeps the DSH 0.4.0-rc.1 baseline');
const ps = read('scripts/upgrade-match.ps1');
for (const tokenText of ['NOT TESTED', '-AllowUntested', 'compat\\dsh.json', 'ELECTRON_RUN_AS_NODE', 'last-upgrade.json', 'skins-backup', 'Get-FileHash']) assert(ps.includes(tokenText), 'updater safety/report token missing: ' + tokenText);
pass('compat manifest and safe upgrade/report script present');

const machinePath = /(?:^|[^A-Za-z])[A-Z]:\\/;

// Localized overview documents point at the privacy-safe 3.0.1 landing capture and describe the current geometry.
for (const [relative, label] of [['docs/DETAIL.md', 'en'], ['docs/DETAIL.zh.md', 'zh']]) {
  const detail = read(relative);
  assert(/^# Claude Desktop Atelier 3/m.test(detail), relative + ' has the current title');
  assert(detail.includes('screenshots/landing-dark.png'), relative + ' embeds the privacy-safe landing capture');
  assert((detail.match(/^!\[/gm) || []).length === 1, relative + ' has exactly one feature image');
  assert(/Sonnet 5\.6/.test(detail) && /288|656/.test(detail), relative + ' describes the measured Sonnet/home geometry');
  assert(/one-click upgrade|一键升级/i.test(detail), relative + ' documents the local one-click upgrade');
  assert(!/Opus 5\.6|v2\.2\.0/.test(detail), relative + ' no longer advertises the 2.x look');
  assert(!machinePath.test(detail), relative + ' contains no machine-specific path');
}

// Public-release privacy gates. These scan every text file that ships in the package.
const shippedText = [
  'package.json', 'README.md', 'README.en.md', 'CHANGELOG.md', 'THIRD_PARTY_NOTICES.md',
  'locale/en.json', 'locale/zh.json', 'docs/DETAIL.md', 'docs/DETAIL.zh.md',
  'docs/安装与一键升级说明书.md', 'compat/dsh.json', 'updater/sources.json', 'cordis.patch.yml',
  'index.js', 'client.js', 'src/client.template.js', 'src/theme.css', 'src/tokens.json',
  'scripts/build.mjs', 'scripts/upgrade-match.ps1',
];
for (const relative of shippedText) {
  assert(!machinePath.test(read(relative)), 'privacy: no machine-specific path in ' + relative);
}
assert(!/nodeValue\.replace/.test(template + client), 'privacy: no hardcoded account-name rewrite in the built client');
const screenshots = json('screenshots.json');
assert(Array.isArray(screenshots) && screenshots.length >= 1 && screenshots.length <= 8, 'screenshots.json declares 1-8 storefront images');
for (const relative of screenshots) assert(existsSync(join(root, relative)) && statSync(join(root, relative)).size > 0, 'missing storefront screenshot ' + relative);

// Syntax of JS halves.
for (const [file, label] of [['client.js', 'client.js'], ['index.js', 'index.js']]) {
  const result = spawnSync(process.execPath, ['--check', join(root, file)], { encoding: 'utf8' });
  assert(result.status === 0, label + ' parses: ' + (result.stderr || '').trim());
}
pass('overview documents updated; Node syntax check passes for both halves');

if (failures.length) {
  console.error('\nFAILED ' + failures.length + ' check(s):');
  for (const failure of failures) console.error(' - ' + failure);
  process.exit(1);
}
console.log('\nAll Claude Desktop Atelier 3.0.1 static checks passed.');
