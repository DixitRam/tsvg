// npm run try [-- file.tsvg]: check dist/ locally before `npm publish ./dist`.
// Serves the built package and one video (default: the tech-explainer example, voice clips stripped) twice:
//   (the Quick voice loads from dist-voice/ via TSVG_VOICE_BASE: run node scripts/build-voice.mjs first)
//   /          a normal page (voice models can download)
//   /artifact  the same page under a CSP like claude.ai artifacts (scripts only from here/jsdelivr npm, no fetch)
import http from 'node:http';
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const file = process.argv[2] || root + 'examples/styles/tech-explainer.tsvg';
const xml = readFileSync(file, 'utf8').replace(/<\?xml[^>]*>\s*/, '').replace(/\s*<voices>[\s\S]*?<\/voices>/, '');
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TSVG local check</title><link rel="icon" href="data:,"><style>html,body{margin:0;background:#000}</style>
<script>window.TSVG_VOICE_BASE = "/voice/";</script><script src="/tsvg.js"></script><script src="/tsvg-libs.js"></script></head><body>
<script type="text/tsvg" data-play>\n${xml}\n</script></body></html>`;
// what we measured in a live artifact: scripts from cdn.jsdelivr.net/npm only, wasm + blob: allowed, every fetch blocked
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/; connect-src blob:; img-src blob: data:; media-src blob: data:; font-src blob: data:; style-src 'unsafe-inline'; worker-src blob:";
const port = +(process.env.PORT || 8790);
http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/artifact') { r.writeHead(200, Object.assign({ 'content-type': 'text/html' }, u === '/artifact' ? { 'content-security-policy': CSP } : {})); return r.end(page); }
  try { const b = readFileSync(root + (u.startsWith('/voice/') ? 'dist-voice' + u.slice(6) : 'dist' + u).replace(/\.\./g, '')); r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(port, () => console.log(`${file}\n  normal page:    http://localhost:${port}/\n  artifact rules: http://localhost:${port}/artifact\nCtrl+C to stop`));
