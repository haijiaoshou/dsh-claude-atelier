/**
 * Claude Desktop Atelier 3 — Host half.
 *
 * The skin still never touches models, providers, accounts, sessions or tools.
 * Since 2.1.0 the Host contributes one owner-only local HTTP endpoint for the
 * in-app "一键升级" button. It scans local release folders for a newer
 * dsh-claude-atelier package, backs up the linked plugin and copies the new
 * main files into it. No remote URL is contacted and the path is never supplied
 * by the browser.
 */
import { cp, mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_NAME = 'dsh-claude-atelier';
const ENDPOINT = '/claude-atelier/upgrade';
const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url));
const MAX_BODY = 16 * 1024;

export const inject = ['webServer'];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function isDirectory(s) {
  return typeof s === 'string' && s.length > 0;
}

function cleanVersion(value) {
  return String(value || '').trim();
}

function numericVersion(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(cleanVersion(value));
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function newer(candidate, current) {
  const a = numericVersion(candidate);
  const b = numericVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function expandEnv(value) {
  return String(value).replace(/%([^%]+)%/g, (whole, name) => process.env[name] || whole);
}

async function readPackageInfo(dir) {
  if (!isDirectory(dir)) return null;
  try {
    const manifestPath = path.join(dir, 'package.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    if (manifest.name !== PACKAGE_NAME) return null;
    const version = cleanVersion(manifest.version);
    if (!numericVersion(version)) return null;
    const required = ['client.js', 'index.js', 'cordis.patch.yml', 'compat/dsh.json'];
    for (const relative of required) {
      const info = await stat(path.join(dir, relative));
      if (!info.isFile() || info.size === 0) return null;
    }
    const compat = JSON.parse(await readFile(path.join(dir, 'compat/dsh.json'), 'utf8'));
    if (compat.skin !== PACKAGE_NAME || cleanVersion(compat.skinVersion) !== version) return null;
    return { dir: await realpath(dir), version };
  } catch {
    return null;
  }
}

async function updateRoots() {
  const roots = [
    process.env.DSH_CLAUDE_ATELIER_UPDATE_DIR,
    path.join(PLUGIN_DIR, 'updates'),
    path.join(path.dirname(PLUGIN_DIR), 'releases'),
    path.join(homedir(), 'Downloads'),
    path.join(homedir(), 'Desktop'),
  ];
  try {
    const config = JSON.parse(await readFile(path.join(PLUGIN_DIR, 'updater/sources.json'), 'utf8'));
    if (Array.isArray(config.roots)) for (const root of config.roots) if (typeof root === 'string') roots.push(expandEnv(root));
  } catch { /* optional local configuration */ }
  return Array.from(new Set(roots.filter(isDirectory)));
}

async function findLatestAvailable(currentDir) {
  const self = await realpath(currentDir).catch(() => path.resolve(currentDir));
  const seen = new Set();
  const infos = [];
  const consider = async (dir) => {
    let real;
    try { real = await realpath(dir); } catch { return; }
    const key = process.platform === 'win32' ? real.toLowerCase() : real;
    if (seen.has(key) || key === (process.platform === 'win32' ? self.toLowerCase() : self)) return;
    seen.add(key);
    const info = await readPackageInfo(real);
    if (info) infos.push(info);
  };
  for (const root of await updateRoots()) {
    if (!(await stat(root).catch(() => null))?.isDirectory()) continue;
    await consider(root);
    let entries = [];
    try { entries = await readdir(root, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries.slice(0, 600)) {
      if (!entry.isDirectory()) continue;
      const outer = path.join(root, entry.name);
      await consider(outer);
      await consider(path.join(outer, 'package'));
    }
  }
  infos.sort((a, b) => newer(a.version, b.version) ? -1 : newer(b.version, a.version) ? 1 : 0);
  return infos[0] || null;
}

async function copyTree(from, to) {
  const info = await stat(from);
  if (info.isDirectory()) {
    await mkdir(to, { recursive: true });
    for (const entry of await readdir(from)) await copyTree(path.join(from, entry), path.join(to, entry));
  } else {
    await cp(from, to, { force: true });
  }
}

async function applyUpgrade() {
  const current = await readPackageInfo(PLUGIN_DIR);
  if (!current) return { ok: false, code: 'current-missing', message: '当前插件目录不完整，未执行升级。' };
  const latest = await findLatestAvailable(PLUGIN_DIR);
  const status = (extra) => ({
    ok: true,
    currentVersion: current.version,
    latestVersion: latest?.version || null,
    upgradeAvailable: !!latest && newer(latest.version, current.version),
    ...extra,
  });
  if (!latest || !newer(latest.version, current.version)) {
    return status({ upgraded: false, upToDate: true });
  }

  const backupRoot = path.join(homedir(), '.dsh', 'skins-backup', PACKAGE_NAME);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(backupRoot, `${stamp}-${current.version}`);
  let started = false;
  try {
    await mkdir(backupRoot, { recursive: true });
    await copyTree(current.dir, backup);
    started = true;
    // Package metadata first, executable/UI payload last: client.js is the HMR
    // trigger, so every other new file has landed before the UI reloads.
    const preferred = ['package.json', 'compat', 'locale', 'updater', 'fonts', 'src', 'scripts', 'docs', 'icon.svg', 'README.md', 'README.en.md', 'CHANGELOG.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'cordis.patch.yml', 'index.js', 'client.js'];
    const present = await readdir(latest.dir);
    const ordered = [
      ...preferred.filter((name) => present.includes(name)),
      ...present.filter((name) => !preferred.includes(name) && name !== 'node_modules' && name !== '.git'),
    ];
    for (const name of ordered) await copyTree(path.join(latest.dir, name), path.join(current.dir, name));
    const report = {
      skin: PACKAGE_NAME,
      version: latest.version,
      previousVersion: current.version,
      via: 'in-app one-click upgrade',
      source: latest.dir,
      installedTo: current.dir,
      backup,
      checkedAt: new Date().toISOString(),
    };
    await writeFile(path.join(homedir(), '.dsh', 'skins-backup', 'last-upgrade.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    return status({ upgraded: true, upToDate: false, fromVersion: current.version, toVersion: latest.version, backup });
  } catch (error) {
    if (started) {
      try { for (const entry of await readdir(backup)) await copyTree(path.join(backup, entry), path.join(current.dir, entry)); } catch { /* report original failure */ }
    }
    return { ok: false, code: 'upgrade-failed', message: String(error?.message || error), restored: started, backup };
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ENDPOINT,
    auth: 'required',
    handler: async (req, res, peer) => {
      if (peer?.principal.kind !== 'owner') return sendJson(res, 403, { ok: false, code: 'forbidden', message: 'owner access required' });
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, code: 'method-not-allowed', message: 'POST only' });
      if (String(req.headers['x-claude-atelier-upgrade'] || '') !== '1') return sendJson(res, 403, { ok: false, code: 'missing-local-header', message: 'local upgrade header required' });
      if (String(req.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase() !== 'application/json') return sendJson(res, 415, { ok: false, code: 'json-required', message: 'application/json required' });
      const body = await readBody(req);
      if (body === null) return sendJson(res, 413, { ok: false, code: 'too-large', message: 'request body too large' });
      let payload;
      try { payload = JSON.parse(body || '{}'); } catch { return sendJson(res, 400, { ok: false, code: 'bad-json', message: 'invalid JSON' }); }
      const action = payload && payload.action === 'upgrade' ? 'upgrade' : 'status';
      try {
        if (action === 'status') {
          const current = await readPackageInfo(PLUGIN_DIR);
          const latest = await findLatestAvailable(PLUGIN_DIR);
          if (!current) return sendJson(res, 500, { ok: false, code: 'current-missing', message: '当前插件目录不完整。' });
          return sendJson(res, 200, { ok: true, currentVersion: current.version, latestVersion: latest?.version || null, upgradeAvailable: !!latest && newer(latest.version, current.version) });
        }
        const result = await applyUpgrade();
        return sendJson(res, result.ok ? 200 : 500, result);
      } catch (error) {
        return sendJson(res, 500, { ok: false, code: 'upgrade-error', message: String(error?.message || error) });
      }
    },
  }), 'claude-atelier: owner-only local one-click upgrade endpoint');
}
