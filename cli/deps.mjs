// Optional tools, installed the first time a command needs them (never at `npm install` time):
//   browser — playwright-core (drives your installed Chrome) for check / preview / make / render / export / test / bake voca
//   voice   — a Python venv with kokoro-onnx + soundfile + fonttools, and the Kokoro model files, for `tsvg bake` (and font subsetting in `pack`)
// Everything lands in $TSVG_CACHE (default ~/.cache/tsvg). `tsvg setup [browser] [voice]` installs ahead of time.
// TSVG_NO_INSTALL=1 turns automatic installs off (the command then says what to install).
import { existsSync, mkdirSync, writeFileSync, createWriteStream, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export const CACHE = process.env.TSVG_CACHE || join(homedir(), '.cache', 'tsvg');
const NO_INSTALL = !!process.env.TSVG_NO_INSTALL;
const PLAYWRIGHT = 'playwright-core@^1.56.0';
const PY_PKGS = ['kokoro-onnx', 'soundfile', 'fonttools'];
const KOKORO_FILES = {
  'kokoro-v1.0.onnx': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx',
  'voices-v1.0.bin': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
};
// older installs (the explainer-video kit) are reused when present, so nothing downloads twice
const LEGACY_PY = join(homedir(), '.cache/explainer-video/py/venv/bin/python');
const LEGACY_MODELS = [join(homedir(), '.cache/explainer-video/py/models'), join(homedir(), '.config/cutaway/kokoro')];

const say = (m) => process.stderr.write('tsvg: ' + m + '\n');
const fail = (m) => { const e = new Error(m); e.tsvg = true; throw e; };

// ───────── browser: playwright-core ─────────
export async function playwright({ install = !NO_INSTALL } = {}) {
  try { return await import('playwright-core'); } catch {}
  const dir = join(CACHE, 'node');
  const load = () => createRequire(join(dir, 'package.json'))('playwright-core');
  try { return load(); } catch {}
  if (!install) fail('needs playwright-core: run `tsvg setup browser` (or npm install playwright-core)');
  say(`first use: installing ${PLAYWRIGHT} into ${dir} (once, ~10 MB; drives your installed Chrome)…`);
  mkdirSync(dir, { recursive: true });
  if (!existsSync(join(dir, 'package.json'))) writeFileSync(join(dir, 'package.json'), '{"private":true}\n');
  const r = spawnSync('npm', ['install', '--prefix', dir, '--no-audit', '--no-fund', '--loglevel=error', PLAYWRIGHT], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) fail('npm install playwright-core failed');
  return load();
}

// ───────── voice: Python with kokoro-onnx (+ fonttools) ─────────
const canImport = (py, mods) => spawnSync(py, ['-c', mods.map((m) => 'import ' + m).join(';')], { stdio: 'ignore' }).status === 0;

// a python that imports every module in mods; installs the voice venv when allowed
export function python(mods, { install = !NO_INSTALL } = {}) {
  const venv = join(CACHE, 'py', 'venv'); const own = join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  for (const py of [process.env.TSVG_PYTHON, own, LEGACY_PY].filter(Boolean)) if (canImport(py, mods)) return py;
  if (!install) return null;
  const sys = ['python3', 'python'].find((p) => spawnSync(p, ['--version'], { stdio: 'ignore' }).status === 0);
  if (!sys) fail('needs Python 3 for local voices (or bake with --tts en=voca)');
  say(`first use: making a Python venv with ${PY_PKGS.join(', ')} in ${venv} (once)…`);
  if (!existsSync(own)) { mkdirSync(join(CACHE, 'py'), { recursive: true }); if (spawnSync(sys, ['-m', 'venv', venv], { stdio: 'inherit' }).status !== 0) fail('python -m venv failed'); }
  if (spawnSync(own, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', ...PY_PKGS], { stdio: 'inherit' }).status !== 0) fail('pip install ' + PY_PKGS.join(' ') + ' failed');
  if (!canImport(own, mods)) fail('venv still cannot import ' + mods.join(', '));
  return own;
}

// the directory holding kokoro-v1.0.onnx + voices-v1.0.bin; downloads them (~340 MB, once) when allowed
export async function kokoroModels({ install = !NO_INSTALL } = {}) {
  const own = join(CACHE, 'kokoro');
  for (const d of [process.env.TSVG_KOKORO_DIR, own, ...LEGACY_MODELS].filter(Boolean)) if (Object.keys(KOKORO_FILES).every((f) => existsSync(join(d, f)))) return d;
  if (!install) fail('needs the Kokoro model files: run `tsvg setup voice` (or set TSVG_KOKORO_DIR)');
  mkdirSync(own, { recursive: true });
  for (const [name, url] of Object.entries(KOKORO_FILES)) {
    if (existsSync(join(own, name))) continue;
    say(`first use: downloading ${name} into ${own} (once)…`);
    const res = await fetch(url); if (!res.ok) fail(`download failed: ${url} (${res.status})`);
    const tmp = join(own, name + '.part'); await pipeline(Readable.fromWeb(res.body), createWriteStream(tmp)); renameSync(tmp, join(own, name));
  }
  return own;
}

// ───────── style templates: fetched from GitHub (at this release's tag) the first time one is used ─────────
// A git checkout has them all in examples/styles/; an npm install carries only the catalogue.
export async function styleFile(root, version, rel, { install = !NO_INSTALL } = {}) {
  const local = join(root, 'examples/styles', rel); if (existsSync(local)) return local;
  const cached = join(CACHE, 'styles', version, rel); if (existsSync(cached)) return cached;
  if (!install) return null;
  const url = `https://raw.githubusercontent.com/Panth977/tsvg/v${version}/examples/styles/${rel.split('/').map(encodeURIComponent).join('/')}`;
  const res = await fetch(url); if (!res.ok) return null;
  mkdirSync(dirname(cached), { recursive: true }); writeFileSync(cached, Buffer.from(await res.arrayBuffer()));
  return cached;
}

// `tsvg setup [browser] [voice]` (no names: both)
export async function setup(what) {
  const all = !what.length;
  if (all || what.includes('browser')) { await playwright({ install: true }); say('browser: ready (playwright-core; uses your Chrome, or $TSVG_CHROME)'); }
  if (all || what.includes('voice')) { const py = python(['kokoro_onnx', 'soundfile', 'fontTools'], { install: true }); const d = await kokoroModels({ install: true }); say(`voice: ready (${py}; models in ${d})`); }
}
