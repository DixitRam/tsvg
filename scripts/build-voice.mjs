// dist-voice/: the npm package @dixitram/tsvg-voice — the player's "Quick voice" (tiny-voca, voice M2) packed as plain
// scripts, so it also runs inside claude.ai artifacts (they load scripts from cdn.jsdelivr.net/npm and block fetch).
// tiny-voca phonemizes with dizione (Python), so Pyodide + numpy come along; the player answers their fetch() from here.
//   voice.js        index: entries { key, at, gz, size } into the joined data, part sizes
//   parts/<n>.js    TSVG_VOICE_PART(n, "<base64>") — every file gzipped, joined, cut into pieces under ~15 MB of text
// Downloads are cached in .cache/voice/. Publish: node scripts/build-voice.mjs && npm publish ./dist-voice --access public
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const root = new URL('..', import.meta.url).pathname;
const VERSION = '0.1.0'; // bump on every publish (npm never takes a version twice); the player pins it (VOICE_CDN)
const PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@0.26.4/'; // the player loads pyodide.js / pyodide.asm.js from here
const NUMPY = 'numpy-1.26.4-cp312-cp312-pyodide_2024_0_wasm32.whl';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.2/dist/';
const VOCA = 'https://huggingface.co/n4ze3m/tiny-voca/resolve/main/';
const DIZ = 'https://cdn.jsdelivr.net/gh/n4ze3m/dizione@8cd889e4de7be6bd1dd2e6891344a0729fa14dd4/'; // the commit tiny-voca's own demo pins
const DIZ_FILES = ['__init__.py', '__main__.py', 'align.py', 'convert.py', 'engine.py', 'g2p.py', 'homographs.py', 'morphology.py', 'normalize.py', 'sentence.py', 'symbols.py', 'tables.py',
  ...['abbreviations', 'chat', 'endings', 'exceptions', 'function_words', 'homograph_fixes', 'homograph_rules', 'letters', 'phrases', 'units'].map((n) => `data/${n}.txt`)];
const DATA_FILES = ['lexicon.tsv', 'lexicon.json', 'align.json', 'g2p.json', 'g2p.npz', 'homographs.json', 'sources.json'];
const cache = root + '.cache/voice/', out = root + 'dist-voice/';
mkdirSync(cache, { recursive: true }); rmSync(out, { recursive: true, force: true }); mkdirSync(out + 'parts', { recursive: true });
async function get(url) {
  const f = cache + url.replace(/[^\w.-]+/g, '_');
  if (!existsSync(f)) { const r = await fetch(url); if (!r.ok) throw new Error(url + ': HTTP ' + r.status); writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('downloaded', url); }
  return readFileSync(f);
}

// key → bytes. URL keys are what Pyodide / onnxruntime fetch (the player serves them); voca: keys the player reads itself.
const files = {
  [PYODIDE + 'pyodide.asm.wasm']: await get(PYODIDE + 'pyodide.asm.wasm'),
  [PYODIDE + 'python_stdlib.zip']: await get(PYODIDE + 'python_stdlib.zip'),
  [PYODIDE + 'pyodide-lock.json']: await get(PYODIDE + 'pyodide-lock.json'),
  [PYODIDE + NUMPY]: await get('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' + NUMPY), // not in the npm package; lock paths resolve against indexURL
  [ORT + 'ort-wasm-simd-threaded.wasm']: await get(ORT + 'ort-wasm-simd-threaded.wasm'),
  'voca:model.onnx': await get(VOCA + 'onnx/model.onnx'),
  'voca:config.json': await get(VOCA + 'config.json'),
};
for (const f of DATA_FILES) files['voca:phonemizer/' + f] = await get(VOCA + 'phonemizer/' + f);
for (const f of DIZ_FILES) files['voca:dizione/' + f] = await get(DIZ + 'src/dizione/' + f);

// gzip each file, join, cut into parts (a part may hold the end of one file and the start of the next)
const index = { version: VERSION, entries: [], parts: [], total: 0, size: 0 };
const blobs = [];
for (const [key, raw] of Object.entries(files)) {
  const gz = gzipSync(raw, { level: 9 });
  index.entries.push({ key, at: index.total, gz: gz.length, size: raw.length });
  blobs.push(gz); index.total += gz.length; index.size += raw.length;
}
const all = Buffer.concat(blobs), PART = 11 * 1024 * 1024 - ((11 * 1024 * 1024) % 3); // whole 3-byte groups: parts decode on their own
for (let o = 0, n = 0; o < all.length; o += PART, n++) {
  const b = all.subarray(o, o + PART);
  writeFileSync(out + `parts/${n}.js`, `TSVG_VOICE_PART(${n},"${b.toString('base64')}");\n`);
  index.parts.push({ n, bytes: b.length });
}
writeFileSync(out + 'voice.js', `globalThis.TSVG_VOICE = ${JSON.stringify(index)};\n`);

writeFileSync(out + 'LICENSE', await get(VOCA + 'LICENSE')); // Apache-2.0
writeFileSync(out + 'NOTICE', `@dixitram/tsvg-voice ${VERSION} repackages these, unchanged except for gzip + base64 packing:
  - tiny-voca model and config (Apache-2.0, n4ze3m) — https://huggingface.co/n4ze3m/tiny-voca
  - tiny-voca phonemizer data (CMUdict, BSD-style; homograph data: see below) — same repo, phonemizer/
  - dizione source at 8cd889e (Apache-2.0, n4ze3m) — https://github.com/n4ze3m/dizione
  - Pyodide 0.26.4 runtime files and lock file (MPL-2.0 / Apache-2.0, Pyodide contributors) — https://pyodide.org
  - NumPy 1.26.4 Pyodide wheel (BSD-3-Clause, NumPy developers; its licenses ship inside the wheel)
  - onnxruntime-web 1.24.2 ort-wasm-simd-threaded.wasm (MIT, Microsoft Corporation)

--- phonemizer/LICENSE.cmudict ---
${await get(VOCA + 'phonemizer/LICENSE.cmudict')}
--- phonemizer/LICENSE.homograph-data ---
${await get(VOCA + 'phonemizer/LICENSE.homograph-data')}`);
writeFileSync(out + 'package.json', JSON.stringify({
  name: '@dixitram/tsvg-voice', version: VERSION, license: 'SEE LICENSE IN NOTICE',
  description: 'tiny-voca text-to-speech (with its dizione phonemizer on Pyodide) packed as plain scripts for the TSVG player, so in-browser narration also works where pages cannot fetch (claude.ai artifacts).',
  repository: { type: 'git', url: 'git+https://github.com/Panth977/tsvg.git' },
  files: ['voice.js', 'parts', 'LICENSE', 'NOTICE'],
}, null, 2) + '\n');
console.log(`dist-voice/ ${VERSION}: ${index.entries.length} files, ${(index.size / 1048576).toFixed(1)} MB → ${(index.total / 1048576).toFixed(1)} MB gzipped, ${index.parts.length} parts`);
