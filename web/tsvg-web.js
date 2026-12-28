// TSVG web mode: runs the JavaScript of a <tsvg mode="web"> document.
// Optional: plain TSVG never needs this file, and it does nothing until a page asks for it
// (new TSVGPlayer(el, { web: true }), or the tsvg command line on your own files).
//
//   const web = await TSVGWeb.load(doc, { url });               // loads <modules>, before the first frame
//   TSVG.renderFrame(ctx, doc, t, opts, layout, images, web);   // moves the script to t, then draws
//
// TSVG owns the clock. The <script> runs once to set things up and returns { seek(t) }: "this is the time, show it".
// It runs again when the options or the layout change, because scene lengths, colours and sizes can change with them.
//   modules    the loaded libraries by name: modules.gsap
//   shape(id)  the shape's values (x, y, rot, scale, opacity, fill, text …): read them, set them, animate them
//   scene(id)  { id, start, dur, end } in seconds
//   W, H, layout, options, theme, duration
//   random()   the same numbers on every run;  random(n): always the same number for the same n (safe inside seek)
(function (root) {
  'use strict';
  const TSVG = root.TSVG || (typeof require === 'function' ? require('./tsvg-core.js') : null);
  const LOAD_TIMEOUT = 30000;

  // attributes the engine reads as structure, not as a value of the frame: a script cannot set these
  const FIXED = new Set(['id', 'at', 'dur', 'when', 'only', 'repeat', 'as', 'clip', 'mask', 'blend', 'src', 'ref', 'poster', 'split', 'rich', 'syntax', 'align', 'fit']);
  // what the engine uses when the attribute is not written: tweens need a number to start from
  const DEFAULTS = { x: 0, y: 0, opacity: 1, rot: 0, scale: 1, sx: 1, sy: 1, skx: 0, sky: 0, blur: 0, sw: 0, grow: 0, ax: 0, ay: 0, draw: 1, x1: 0, y1: 0, x2: 0, y2: 0, gap: 0, pad: 0, from: 0, to: 360, offset: 0, reveal: 1, maxw: 0 };
  const BY_TYPE = {
    rect: { w: 100, h: 100, r: 0 }, image: { w: 100, h: 100, r: 0 }, video: { w: 1280, h: 720, r: 0, start: 0, rate: 1, vol: 0 }, circle: { r: 50 }, ellipse: { rx: 50, ry: 50 },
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
  function makeShape(node, over, env) {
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
      get: (o, k) => (allowed.has(k) ? (over[k] !== undefined ? over[k] : read(k)) : k === 'id' ? node.a.id : k === 'type' ? node.type : o[k]),
      has: (o, k) => allowed.has(k) || k in o,
      set(o, k, v) {
        if (allowed.has(k)) {
          if (typeof v === 'number' && !isFinite(v)) throw new Error(name + '.' + k + ' was set to ' + v);
          if (v == null) delete over[k]; else over[k] = v; // null: back to what the document says
        } else if (typeof k === 'symbol' || k[0] === '_') o[k] = v;
        else throw new Error(name + '.' + k + (FIXED.has(k) || k === 'type' ? ' cannot be set from a script' : ': <' + node.type + '> has no "' + k + '"' + TSVG.hint(k, [...allowed])));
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

  class Web {
    constructor(doc, modules) { this.script = doc.web.script; this.modules = modules; this.key = null; this.values = new Map(); this.inst = null; this.error = null; }
    // the script's values for the frame at t: shape id → { property: value }. doc is already timed for these options.
    frame(doc, t, opts, layout) {
      const key = JSON.stringify([layout.id, doc.options.map((o) => opts[o.id]), opts.lang]);
      if (key !== this.key) { this.reset(); this.key = key; try { this.setup(doc, opts, layout); } catch (e) { this.error = e; } }
      if (this.error) throw this.error; // a broken script fails once, not sixty times a second
      if (this.inst && this.inst.seek) { try { this.inst.seek(t); } catch (e) { throw scriptError(e, this.script, this.file); } }
      return this.values;
    }
    setup(doc, opts, layout) {
      if (!this.script) return;
      this.file = 'tsvg-script-' + ++runs + '.js';
      this.reads = new Map(); const values = this.values = new Map(), made = new Map(), all = shapesOf(doc);
      const shape = (id) => {
        if (made.has(id)) return made.get(id);
        const f = all.get(id); if (!f) throw new Error('shape("' + id + '"): no shape has that id' + TSVG.hint(String(id), [...all.keys()]));
        const env = TSVG.makeEnv(doc, opts, layout, f.sc ? f.sc.start : 0, null);
        if (f.sc) Object.assign(env, { scene: f.sc, vars: Object.assign(env.vars, { T: 0, p: 0, sdur: f.sc.dur }) });
        const over = Object.create(null); values.set(id, over);
        const m = makeShape(f.node, over, env); made.set(id, m.s); this.reads.set(id, m.read); return m.s;
      };
      const scene = (id) => {
        const s = doc.scenes.find((x) => x.id === id); if (!s) throw new Error('scene("' + id + '"): no scene has that id' + TSVG.hint(String(id), doc.scenes.map((x) => x.id)));
        return { id: s.id, start: s.start, dur: s.dur, end: s.start + s.dur };
      };
      const next = mulberry(1); const random = (n) => (n === undefined ? next() : mulberry(hash(n))());
      const theme = Object.assign({}, TSVG.makeEnv(doc, opts, layout, 0, null).theme);
      const give = { modules: this.modules, shape, scene, W: layout.w, H: layout.h, layout: layout.id, options: Object.assign({}, opts), theme, duration: doc.duration, random };
      let out;
      try { out = new Function(...Object.keys(give), '"use strict";' + this.script.code + '\n//# sourceURL=' + this.file)(...Object.values(give)); }
      catch (e) { throw scriptError(e, this.script, this.file); }
      if (out && typeof out.then === 'function') throw scriptError('must return { seek(t) { … } } directly, not a promise', this.script, this.file);
      if (out != null && typeof out.seek !== 'function') throw scriptError('must return { seek(t) { … } }', this.script, this.file);
      this.inst = out || null;
    }
    // the value a shape has when the script does not set it (tsvg check compares with it)
    base(id, k) { return this.reads.get(id)(k); }
    // forget the running script: the next frame starts it again
    reset() { const i = this.inst; this.inst = null; this.key = null; this.error = null; this.values = new Map(); if (i && typeof i.dispose === 'function') { try { i.dispose(); } catch (e) { console.error(e); } } }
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
    return new Web(doc, modules);
  }

  root.TSVGWeb = { load };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TSVGWeb;
})(typeof window !== 'undefined' ? window : globalThis);
