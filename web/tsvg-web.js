// TSVG web mode: runs the JavaScript of a <tsvg mode="web"> document.
// Optional: plain TSVG never needs this file, and it does nothing until a page asks for it
// (new TSVGPlayer(el, { web: true }), or the tsvg command line on your own files).
//
//   const web = await TSVGWeb.load(doc, { url });               // loads <modules>, before the first frame
//   await web.prepare(doc, opts, layout);                       // starts the script; waits for its textures and models
//   TSVG.renderFrame(ctx, doc, t, opts, layout, images, web);   // moves the script to t, then draws
//
// TSVG owns the clock. The <script> runs once to set things up and returns { seek(t) }: "this is the time, show it".
// The script may use await (textures, models): no frame is drawn before it has finished.
// It runs again when the options or the layout change, because scene lengths, colours and sizes can change with them.
//   modules    the loaded libraries by name: modules.gsap
//   shape(id)  the shape's values (x, y, rot, scale, opacity, fill, text …): read them, set them, animate them
//   shape(id).canvas   for <canvas id="…">: a real canvas to draw on, for Three.js and others. Draw it inside seek(t).
//   file(id)   the address of an <asset>, for loaders
//   scene(id)  { id, start, dur, end } in seconds
//   W, H, layout, options, theme, duration
//   random()   the same numbers on every run;  random(n): always the same number for the same n (safe inside seek)
// It may also return
//   sound(ac)  its sound for the whole video. ac is an OfflineAudioContext as long as the video, where ac time = video time:
//              connect everything to ac.destination and start it at the second it belongs to. TSVG calls it once, keeps
//              the result and plays it like any other clip, on its own clock; exports mix in the same result.
//   dispose()  called before the script runs again.
(function (root) {
  'use strict';
  const TSVG = root.TSVG || (typeof require === 'function' ? require('./tsvg-core.js') : null);
  const LOAD_TIMEOUT = 30000, START_TIMEOUT = 60000, RATE = 48000;
  const AsyncFunction = (async () => {}).constructor;

  // attributes the engine reads as structure, not as a value of the frame: a script cannot set these
  const FIXED = new Set(['id', 'at', 'dur', 'when', 'only', 'repeat', 'as', 'clip', 'mask', 'blend', 'src', 'ref', 'poster', 'split', 'rich', 'syntax', 'align', 'fit']);
  // what the engine uses when the attribute is not written: tweens need a number to start from
  const DEFAULTS = { x: 0, y: 0, opacity: 1, rot: 0, scale: 1, sx: 1, sy: 1, skx: 0, sky: 0, blur: 0, sw: 0, grow: 0, ax: 0, ay: 0, draw: 1, x1: 0, y1: 0, x2: 0, y2: 0, gap: 0, pad: 0, from: 0, to: 360, offset: 0, reveal: 1, maxw: 0 };
  const BY_TYPE = {
    rect: { w: 100, h: 100, r: 0 }, canvas: { w: 100, h: 100, r: 0 }, image: { w: 100, h: 100, r: 0 }, video: { w: 1280, h: 720, r: 0, start: 0, rate: 1, vol: 0 }, circle: { r: 50 }, ellipse: { rx: 50, ry: 50 },
    text: { size: 48, weight: 400, lh: 1.25, ls: 0, stagger: 0.06, text: '' }, path: { d: '' }, row: { r: 0 }, col: { r: 0 }, grid: { r: 0, cols: 2 },
  };

  // ───────── errors: point at the document's line ─────────
  let runs = 0, wrapLines = null;
  const lineIn = (e, file) => { const m = new RegExp(file.replace(/\./g, '\\.') + ':(\\d+)').exec(String(e && e.stack)); return m ? +m[1] : null; };
  // browsers put a line or two of their own before the code of new Function(): measure how many
  function wrapped() {
    if (wrapLines == null) { try { new Function('a', 'throw new Error()\n//# sourceURL=tsvg-probe.js')(); } catch (e) { wrapLines = (lineIn(e, 'tsvg-probe.js') || 1) - 1; } }
    return wrapLines;
  }
  function scriptError(e, script, file) {
    const k = lineIn(e, file); const err = new Error('line ' + (script.line + (k ? k - wrapped() - 1 : 0)) + ' <script>: ' + (e && e.message || e)); err.cause = e; return err;
  }

  // ───────── shape(id) ─────────
  function makeShape(node, over, env, canvas) {
    const allowed = new Set(TSVG.COMMON.concat(TSVG.ATTRS[node.type] || []).filter((k) => !FIXED.has(k)));
    const type = BY_TYPE[node.type] || {}; const base = {}; const own = {}; // own: names a library adds for itself (_gsap)
    const name = 'shape("' + node.a.id + '")';
    const read = (k) => {
      if (k in base) return base[k];
      const d = k in type ? type[k] : k === 'fill' && node.type === 'text' ? env.theme.fg || '#fff' : DEFAULTS[k];
      let v; try { v = TSVG.attr(node, k, env, env.doc, d); } catch (e) { v = d; } // an expression that needs a repeat's variable
      return (base[k] = v);
    };
    const s = new Proxy(own, {
      get: (o, k) => (allowed.has(k) ? (over[k] !== undefined ? over[k] : read(k)) : k === 'id' ? node.a.id : k === 'type' ? node.type : k === 'canvas' && node.type === 'canvas' ? canvas(read) : o[k]),
      has: (o, k) => allowed.has(k) || k in o,
      set(o, k, v) {
        if (allowed.has(k)) {
          if (typeof v === 'number' && !isFinite(v)) throw new Error(name + '.' + k + ' was set to ' + v);
          if (v == null) delete over[k]; else over[k] = v; // null: back to what the document says
        } else if (typeof k === 'symbol' || k[0] === '_') o[k] = v;
        else throw new Error(name + '.' + k + (FIXED.has(k) || k === 'type' || (k === 'canvas' && node.type === 'canvas') ? ' cannot be set from a script' : ': <' + node.type + '> has no "' + k + '"' + TSVG.hint(k, [...allowed])));
        return true;
      },
      deleteProperty(o, k) { if (allowed.has(k)) delete over[k]; else delete o[k]; return true; },
    });
    return { s, read };
  }

  // seeded random numbers (mulberry32), and one number per seed
  function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h | 0; }

  // every shape with an id, and the scene it is in
  function shapesOf(doc) {
    const out = new Map();
    const walk = (nodes, sc) => { for (const n of nodes) { if (n.a.id != null && !out.has(n.a.id)) out.set(n.a.id, { node: n, sc }); walk(n.children, sc); } };
    for (const sc of doc.scenes) walk(sc.nodes, sc);
    walk(doc.backdrop); walk(doc.overlay);
    for (const g of [doc.symbols, doc.clips, doc.masks]) for (const nodes of Object.values(g)) walk(nodes);
    return out;
  }

  // end a run: its own dispose(), then give back the graphics memory (browsers allow only about 16 WebGL canvases at once)
  function stop(inst, canvases) {
    if (inst && typeof inst.dispose === 'function') { try { inst.dispose(); } catch (e) { console.error(e); } }
    for (const c of canvases ? canvases.values() : []) { const gl = c.getContext('webgl2') || c.getContext('webgl'); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  }
  // loaders reject with an event when a picture fails: say which one
  function failedLoad(e) { const s = e && e.target && (e.target.currentSrc || e.target.src); return s ? new Error('cannot load ' + String(s).slice(0, 200) + ' (missing, or its site does not allow use from other pages: CORS)') : e; }

  // an AudioBuffer as a 16-bit WAV file. In pieces: the browser takes each one out of this page's memory (it may use the
  // disk), so a long video's sound is never here twice. peak > 1 means it was too loud and is cut off.
  async function wav(buf) {
    const ch = Math.min(2, buf.numberOfChannels), n = buf.length, data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c)), bytes = n * ch * 2;
    const h = new DataView(new ArrayBuffer(44)); const w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); h.setUint32(4, 36 + bytes, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, ch, true);
    h.setUint32(24, buf.sampleRate, true); h.setUint32(28, buf.sampleRate * ch * 2, true); h.setUint16(32, ch * 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, bytes, true);
    const parts = [h.buffer], STEP = 1 << 18; let peak = 0;
    for (let at = 0; at < n; at += STEP) {
      const m = Math.min(STEP, n - at), out = new Int16Array(m * ch);
      for (let c = 0; c < ch; c++) { const d = data[c]; for (let i = 0; i < m; i++) { const v = d[at + i], a = v < 0 ? -v : v; if (a > peak) peak = a; out[i * ch + c] = a > 1 ? (v < 0 ? -32767 : 32767) : Math.round(v * 32767); } }
      parts.push(new Blob([out])); await new Promise((r) => setTimeout(r)); // let the page breathe
    }
    return { blob: new Blob(parts, { type: 'audio/wav' }), peak, duration: n / buf.sampleRate };
  }

  class Web {
    constructor(doc, modules, url) { this.url = url; this.pending = null; this.script = doc.web.script; this.modules = modules; this.key = null; this.values = new Map(); this.inst = null; this.error = null; }
    // the script's values for the frame at t: shape id → { property: value }. doc is already timed for these options.
    frame(doc, t, opts, layout) {
      this.start(doc, opts, layout);
      if (this.pending) throw new Error('the script is still loading (await web.prepare(doc, opts, layout) before drawing)');
      if (this.error) throw this.error; // a broken script fails once, not sixty times a second
      if (this.inst && this.inst.seek) { try { this.inst.seek(t); } catch (e) { throw scriptError(e, this.script, this.file); } }
      return this.values;
    }
    // start the script for these options and layout, if it is not already running for them
    start(doc, opts, layout) {
      const key = JSON.stringify([layout.id, doc.options.map((o) => opts[o.id]), opts.lang]);
      if (key !== this.key) { this.reset(); this.key = key; try { this.setup(doc, opts, layout); } catch (e) { this.error = e; } }
    }
    // a promise while the script waits for something (textures, models), else null. It never rejects: the next frame reports the error.
    prepare(doc, opts, layout) { this.start(TSVG.forOptions(doc, opts), opts, layout); return this.pending; }
    // the script's sound for the options it runs with: a promise for { blob (WAV), peak, duration }, or null when it has none.
    // Made once per run; ask after prepare().
    sound() {
      const inst = this.inst; if (!inst || typeof inst.sound !== 'function') return null;
      if (!this.made) this.made = (async (file, len) => {
        try {
          const ac = new root.OfflineAudioContext(2, Math.max(1, Math.ceil(len * RATE)), RATE);
          const own = await inst.sound(ac); // a library that renders by itself may return its AudioBuffer
          if (own != null && !(own instanceof root.AudioBuffer)) throw new Error('sound(ac) must connect to ac.destination and return nothing, or return an AudioBuffer');
          return await wav(own || await ac.startRendering());
        } catch (e) { throw scriptError(e, this.script, file); }
      })(this.file, this.length);
      return this.made;
    }
    setup(doc, opts, layout) {
      if (!this.script) return;
      this.length = doc.duration;
      this.file = 'tsvg-script-' + ++runs + '.js';
      const canvases = new Map(); this.reads = new Map(); const values = this.values = new Map(), made = new Map(), all = shapesOf(doc); values.canvases = canvases;
      // one canvas pixel per layout unit: the player and an export scale the same picture
      const canvasOf = (id) => (read) => { let c = canvases.get(id); if (!c) { c = root.document.createElement('canvas'); c.width = Math.max(1, Math.round(+read('w'))); c.height = Math.max(1, Math.round(+read('h'))); canvases.set(id, c); } return c; };
      const shape = (id) => {
        if (made.has(id)) return made.get(id);
        const f = all.get(id); if (!f) throw new Error('shape("' + id + '"): no shape has that id' + TSVG.hint(String(id), [...all.keys()]));
        const env = TSVG.makeEnv(doc, opts, layout, f.sc ? f.sc.start : 0, null);
        if (f.sc) Object.assign(env, { scene: f.sc, vars: Object.assign(env.vars, { T: 0, p: 0, sdur: f.sc.dur }) });
        const over = Object.create(null); values.set(id, over);
        const m = makeShape(f.node, over, env, canvasOf(id)); made.set(id, m.s); this.reads.set(id, m.read); return m.s;
      };
      const scene = (id) => {
        const s = doc.scenes.find((x) => x.id === id); if (!s) throw new Error('scene("' + id + '"): no scene has that id' + TSVG.hint(String(id), doc.scenes.map((x) => x.id)));
        return { id: s.id, start: s.start, dur: s.dur, end: s.start + s.dur };
      };
      const file = (id) => { const a = doc.assets[id]; if (!a) throw new Error('file("' + id + '"): no <asset> has that id' + TSVG.hint(String(id), Object.keys(doc.assets))); return /^(https?|data|blob):/.test(a.src) ? a.src : this.url(a.src); };
      const next = mulberry(1); const random = (n) => (n === undefined ? next() : mulberry(hash(n))());
      const theme = Object.assign({}, TSVG.makeEnv(doc, opts, layout, 0, null).theme);
      const give = { modules: this.modules, shape, file, scene, W: layout.w, H: layout.h, layout: layout.id, options: Object.assign({}, opts), theme, duration: doc.duration, random };
      const file_ = this.file, src = [...Object.keys(give), '"use strict";' + this.script.code + '\n//# sourceURL=' + file_]; let out;
      try {
        let f; try { f = new Function(...src); } catch (e) { try { f = new AsyncFunction(...src); } catch (e2) { throw e; } } // await is only allowed in the second
        out = f(...Object.values(give));
      } catch (e) { throw scriptError(e, this.script, file_); }
      const use = (o) => { if (o != null && typeof o.seek !== 'function' && typeof o.sound !== 'function') throw scriptError('must return { seek(t) { … } }', this.script, file_); this.inst = o || null; };
      if (!out || typeof out.then !== 'function') return use(out);
      let timer; const late = new Promise((ok, no) => { timer = setTimeout(() => no(new Error('still waiting for a file after ' + START_TIMEOUT / 1000 + ' s')), START_TIMEOUT); });
      const mine = this.pending = Promise.race([out, late]).then(
        (o) => { if (this.pending === mine) { this.pending = null; try { use(o); } catch (e) { this.error = e; } } else stop(o, canvases); },
        (e) => { if (this.pending === mine) { this.pending = null; this.error = scriptError(failedLoad(e), this.script, file_); } },
      ).finally(() => clearTimeout(timer));
    }
    // the value a shape has when the script does not set it (tsvg check compares with it)
    base(id, k) { return this.reads.get(id)(k); }
    // forget the running script: the next frame starts it again
    reset() { const i = this.inst, c = this.values.canvases; const waiting = this.pending; this.inst = this.key = this.error = this.pending = this.made = null; this.values = new Map(); if (!waiting) stop(i, c); }
    dispose() { this.reset(); }
  }

  // load the libraries of a mode="web" document. url(path) → URL for files next to the document.
  async function load(doc, { url = (p) => p } = {}) {
    if (!doc.web) return null;
    const modules = {};
    await Promise.all(doc.web.modules.map(async (l) => {
      const u = /^(https?|data|blob):/.test(l.src) ? l.src : url(l.src); let timer;
      const late = new Promise((ok, no) => { timer = setTimeout(() => no(new Error('no answer after ' + LOAD_TIMEOUT / 1000 + ' s')), LOAD_TIMEOUT); });
      const again = () => new Promise((r) => setTimeout(r, 700)).then(() => import(u)); // one more try: a CDN can fail for a moment
      try { modules[l.name] = await Promise.race([import(u).catch(again), late]); }
      catch (e) { throw new Error('line ' + l.line + ' <module>: cannot load "' + l.name + '" from ' + l.src.slice(0, 200) + ' (' + (e && e.message || e) + '). Libraries need internet.'); }
      finally { clearTimeout(timer); }
    }));
    return new Web(doc, modules, url);
  }

  root.TSVGWeb = { load };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TSVGWeb;
})(typeof window !== 'undefined' ? window : globalThis);
