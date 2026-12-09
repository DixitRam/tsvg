// Set the release version everywhere it is written down, then tag it:
//   node scripts/version.mjs 0.14.0 && git commit -am "0.14.0: …" && git tag v0.14.0 && git push --follow-tags
// (the v* tag makes CI publish @panth977/tsvg on JSR). The npm build (@dixitram/tsvg) takes the same version; the Flutter package keeps its own.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const v = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v || '')) { console.error('usage: node scripts/version.mjs <x.y.z>'); process.exit(1); }
const old = JSON.parse(readFileSync(root + 'deno.json', 'utf8')).version;
const edit = (file, fn) => { const s = readFileSync(root + file, 'utf8'); const t = fn(s); if (t === s) console.warn('unchanged: ' + file); else writeFileSync(root + file, t); };
const json = (file) => edit(file, (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${v}$2`));
['deno.json', 'package.json', '.claude-plugin/plugin.json'].forEach(json);
edit('.claude-plugin/marketplace.json', (s) => s.replace(/("version":\s*")[^"]+(")/g, `$1${v}$2`));
edit('web/tsvg-core.js', (s) => s.replace(/const PKG = '[^']+'/, `const PKG = '${v}'`));
for (const f of ['mod.ts', 'README.md']) edit(f, (s) => s.replaceAll(`@panth977/tsvg@${old}`, `@panth977/tsvg@${v}`));
console.log(`${old} → ${v}`);
