// TSVG web player: the reference engine for browsers.
// The .tsvg document carries no HTML/JS; this file is the engine that plays it:
// canvas renderer, video controls modelled on native players (tap shows controls,
// centre play/pause and ±10 s, double-tap sides to skip, scrubber with chapters
// and previews, volume, settings menu with speed / captions / document options,
// fullscreen, sharp zoom) and a WebAudio mixer with voice / music / sfx buses.
// The UI lives in a shadow root, so host-page CSS can't break it and it can't leak out.
(function (root) {
  'use strict';
  const TSVG = root.TSVG;
  const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // icons (24×24, currentColor)
  const I = {
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',
    replay: '<path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/>',
    back: '<path d="M11.5 5V2l-5 4 5 4V7a6 6 0 1 1-6 6h-2a8 8 0 1 0 8-8z"/><text x="12" y="16.2" font-size="6.6" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">10</text>',
    fwd: '<path d="M12.5 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.2" font-size="6.6" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">10</text>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    volLow: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    cc: '<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="12" y="15" font-size="7" font-weight="800" text-anchor="middle" font-family="system-ui,sans-serif">CC</text>',
    gear: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    exitFull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    chevron: '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    left: '<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  };
  const svg = (name, cls) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${I[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // host element only (zero specificity: any page rule wins); everything else is inside the shadow root
  const HOST_CSS = ':where(.tsvgp){display:block;position:relative;width:100%;height:100%;background:#000;overflow:hidden;border-radius:12px;outline:none}' +
    '.tsvgp.tsvgp-pfs{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;border-radius:0!important}';
  const CSS = `
  :host{-webkit-tap-highlight-color:transparent}
  .p{position:absolute;inset:0;color:#fff;font:14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
  canvas.main{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:default}
  .zoomed canvas.main{cursor:grab}
  button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;border-radius:50%;flex:none}
  button:focus-visible{outline:2px solid #fff8;outline-offset:2px}
  svg{width:24px;height:24px;display:block}
  .ctl{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .2s,visibility 0s .2s;pointer-events:none}
  .show .ctl{opacity:1;visibility:visible;transition:opacity .15s}
  .show .ctl .hit{pointer-events:auto}
  .scrim{position:absolute;inset:0;background:linear-gradient(#0006,transparent 12%,transparent 76%,#0009)}
  .narrow .scrim{background:#0008}
  .mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:clamp(18px,8vw,64px)}
  .mid button{width:56px;height:56px;background:#000a}
  .mid button svg{width:30px;height:30px}
  .mid [data-a=play]{width:72px;height:72px}
  .mid [data-a=play] svg{width:40px;height:40px}
  .wide .mid [data-a=back],.wide .mid [data-a=fwd]{display:none}
  .wide.playing .mid{display:none}
  .bottom{position:absolute;left:0;right:0;bottom:0;padding:0 12px 6px}
  .track{position:relative;height:28px;cursor:pointer;touch-action:none}
  .rail,.fill{position:absolute;left:0;top:12px;height:4px;border-radius:2px;transition:height .12s,top .12s}
  .rail{right:0;background:#ffffff40}
  .fill{background:#ff2d48}
  .track:hover .rail,.track:hover .fill,.drag .rail,.drag .fill{top:11px;height:6px}
  .tick{position:absolute;top:10px;width:3px;height:8px;margin-left:-1px;background:#000b;border-radius:1px}
  .knob{position:absolute;top:7px;width:14px;height:14px;margin-left:-7px;background:#ff2d48;border-radius:50%;transform:scale(.85);transition:transform .12s}
  .track:hover .knob,.drag .knob{transform:scale(1.15)}
  .tip{position:absolute;bottom:30px;transform:translateX(-50%);display:none;text-align:center;pointer-events:none}
  .tip canvas{display:block;border:2px solid #fff;border-radius:8px;background:#000}
  .tip span{display:inline-block;margin-top:5px;padding:2px 7px;background:#000c;border-radius:5px;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .row{display:flex;align-items:center;gap:2px;height:40px}
  .row button{width:40px;height:40px;border-radius:8px}
  .row button:hover{background:#ffffff1f}
  .time{font-variant-numeric:tabular-nums;font-size:13px;margin:0 8px;white-space:nowrap}
  .chap{opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;font-size:13px}
  .chap:empty{visibility:hidden}
  .vol{display:flex;align-items:center}
  .vol input{width:0;opacity:0;transition:width .15s,opacity .15s;margin:0;accent-color:#fff;height:4px;cursor:pointer}
  .vol:hover input,.vol:focus-within input{width:72px;opacity:1;margin:0 6px 0 2px}
  [data-a=rate]{font-size:13px;font-weight:600;width:auto!important;padding:0 8px;border-radius:8px}
  .cc-on [data-a=cc]{box-shadow:inset 0 -3px 0 -1px #ff2d48}
  .narrow .wideonly,.wideonly.hidden,.row .hidden{display:none!important}
  .toast{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:stretch;gap:8px;width:min(340px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;box-sizing:border-box;background:#1c1c1ef5;border-radius:14px;padding:16px;font-size:14px;line-height:1.4;text-align:center;box-shadow:0 6px 24px #0008;pointer-events:auto;z-index:2}
  .toast.on{display:flex}
  .toast .t{font-weight:600;margin:0 18px 4px}
  .toast button{border-radius:10px;padding:10px 12px;font-size:13.5px;font-weight:600;background:#ffffff1f;justify-content:center;text-align:center}
  .toast button:hover{background:#ffffff33}
  .toast button.go{background:#fff;color:#000}
  .toast button.go:hover{background:#e8e8e8}
  .toast .bar{height:6px;border-radius:3px;background:#ffffff26;overflow:hidden;margin:6px 0 2px}
  .toast .bar i{display:block;height:100%;width:0;background:#fff;border-radius:3px;transition:width .25s}
  .toast .bar.ind i{width:35%;animation:tsvgp-ind 1.1s ease-in-out infinite}
  @keyframes tsvgp-ind{from{transform:translateX(-100%)}to{transform:translateX(290%)}}
  .toast .sub{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums;min-height:1.4em}
  .toast button.x{position:absolute;top:6px;right:6px;background:none;opacity:.7;padding:6px 9px}
  .menu .note{padding:8px 14px;font-size:12.5px;opacity:.75;line-height:1.4;white-space:normal;max-width:300px}
  .wide .narrowonly{display:none!important}
  .cc{position:absolute;left:50%;bottom:var(--ccb,16px);transform:translateX(-50%);width:max-content;max-width:86%;text-align:center;pointer-events:none;font-size:var(--ccs,16px);transition:bottom .2s}
  .show .cc{--ccb:var(--ccb-show,80px)}
  .short.show .cc{display:none}
  .cc span{background:#000c;padding:2px 8px;border-radius:4px;line-height:1.55;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  .ripple{position:absolute;top:0;bottom:0;width:34%;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:13px;opacity:0;transition:opacity .35s;pointer-events:none;background:radial-gradient(circle at var(--rx) 50%,#ffffff26 0,#ffffff12 45%,transparent 70%)}
  .ripple.l{left:0;--rx:0%} .ripple.r{right:0;--rx:100%}
  .ripple.on{opacity:1;transition:none}
  .zoomtag{position:absolute;top:10px;left:10px;background:#000b;padding:4px 10px;border-radius:14px;font-size:12px;display:none;pointer-events:auto;cursor:pointer}
  .zoomed .zoomtag{display:block}
  .menu{position:absolute;right:12px;bottom:56px;background:#1c1c1ef5;border-radius:12px;min-width:250px;max-width:calc(100% - 24px);max-height:calc(100% - 72px);overflow:auto;box-shadow:0 10px 40px #000a;display:none;padding:6px 0;pointer-events:auto;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .menu.open{display:block}
  .narrow .menu{left:0;right:0;bottom:0;max-width:none;max-height:calc(100% - 8px);border-radius:16px 16px 0 0;padding:6px 0 14px}
  .narrow .menu:before{content:"";display:block;width:36px;height:4px;border-radius:2px;background:#fff5;margin:4px auto 6px}
  .menu .item{display:flex;align-items:center;gap:12px;width:100%;padding:0 14px;height:44px;border-radius:0;font-size:14px;text-align:left;justify-content:flex-start}
  .menu .item:hover{background:#ffffff14}
  .menu .item .k{flex:1}
  .menu .item .v{opacity:.7;font-size:13px}
  .menu .item svg{width:20px;height:20px;opacity:.8}
  .menu .head{font-weight:600;border-bottom:1px solid #ffffff1a;margin-bottom:4px}
  .menu .item .ck{width:20px;display:inline-flex}
  .menu .item:not(.on) .ck svg{visibility:hidden}
  .menu-bg{position:absolute;inset:0;display:none;pointer-events:auto}
  .menu-open .menu-bg{display:block}
  .narrow.menu-open .menu-bg{background:#0006}
  .notice{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:15px;line-height:1.5;white-space:pre-line;color:#ddd}
  .blocked .notice{display:flex} .blocked .ctl,.blocked .cc{display:none}
  .err{position:absolute;left:12px;top:12px;right:12px;color:#ff6b6b;font:13px ui-monospace,monospace;pointer-events:none}`;

  const MAX_DENSITY = 1.5; // canvas pixels per layout unit (before zoom), see draw()
  class Player {
    // files: { path → URL } (e.g. blob URLs from a .tsvg.zip); base: URL the relative paths resolve against;
    // controls: false draws frames only (posters, thumbnails)
    // web: true lets mode="web" documents run their JavaScript (needs web/tsvg-web.js). A script can do whatever this page
    // can, so allow it only for documents you trust, never on a page that opens other people's files. Off by default.
    constructor(host, { files = {}, base, onOptions, controls = true, web = false } = {}) {
      if (!document.getElementById('tsvgp-css')) { const st = document.createElement('style'); st.id = 'tsvgp-css'; st.textContent = HOST_CSS; document.head.appendChild(st); }
      this.host = host; this.allowWeb = web === true; this.web = null; this.blocked = ''; this.files = files; this.base = base || (typeof location !== 'undefined' ? location.href : ''); this.onOptions = onOptions;
      this.t = 0; this.rate = 1; this.playing = false; this.cc = true; this.layoutPref = 'auto'; this.volume = 1; this.muted = false; this.controls = controls;
      this.zoom = 1; this.panX = 0; this.panY = 0; this.images = {}; this.loadedFonts = new Set(); this.lines = [];
      this.el = document.createElement('div'); this.el.className = 'tsvgp'; this.el.tabIndex = 0;
      this.el.setAttribute('role', 'region'); this.el.setAttribute('aria-label', 'Video player');
      const sr = this.el.attachShadow({ mode: 'open' });
      sr.innerHTML = `<style>${CSS}</style><div class="p">
        <canvas class="main"></canvas>
        <div class="cc"></div>
        <div class="ripple l">${svg('back')}<span>10 s</span></div><div class="ripple r"><span>10 s</span>${svg('fwd')}</div>
        <div class="menu-bg"></div>
        <div class="ctl">
          <div class="scrim"></div>
          <div class="mid">
            <button class="hit" data-a="back" aria-label="Back 10 seconds">${svg('back')}</button>
            <button class="hit" data-a="play" aria-label="Play">${svg('play')}</button>
            <button class="hit" data-a="fwd" aria-label="Forward 10 seconds">${svg('fwd')}</button>
          </div>
          <div class="bottom hit">
            <div class="track" role="slider" aria-label="Seek" tabindex="0"><div class="rail"></div><div class="fill"></div><div class="ticks"></div><div class="knob"></div><div class="tip"><canvas></canvas><span></span></div></div>
            <div class="row">
              <button class="wideonly" data-a="play2" aria-label="Play">${svg('play')}</button>
              <div class="vol"><button data-a="mute" aria-label="Mute (m)">${svg('vol')}</button><input class="wideonly" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"></div>
              <span class="time"></span><span class="chap"></span>
              <button class="hidden" data-a="voice" aria-label="Narration voice">${svg('mic')}</button>
              <button data-a="cc" aria-label="Captions (c)">${svg('cc')}</button>
              <button class="wideonly" data-a="rate" aria-label="Playback speed">1×</button>
              <button data-a="menu" aria-label="Settings">${svg('gear')}</button>
              <button data-a="fs" aria-label="Fullscreen (f)">${svg('full')}</button>
            </div>
          </div>
        </div>
        <div class="zoomtag" title="Reset zoom"></div>
        <div class="menu" role="menu"></div>
        <div class="toast" role="status"></div>
        <div class="notice" role="status"></div>
        <div class="err"></div>
      </div>`;
      host.appendChild(this.el);
      this.sr = sr; this.p = sr.querySelector('.p');
      this.q = (s) => sr.querySelector(s);
      this.canvas = this.q('canvas.main'); this.ctx = this.canvas.getContext('2d');
      if (!controls) { this.q('.ctl').remove(); this.q('.cc').remove(); this.q('.menu').remove(); }
      else this.wire();
      this.showControls(true);
      new ResizeObserver(() => this.draw()).observe(this.el);
    }

    url(path) { return this.files[path] || new URL(path, this.base).href; }
    // the document as timed for the current options (scene lengths may follow the narration's language)
    get tl() { return TSVG.forOptions(this.doc, this.opts); }
    async load(xml) {
      // imports / components: load the libraries (tsvg:<name> from jsr.io at this engine's version), flatten, serve their files
      if (TSVG.needsLibs(xml)) {
        // root.TSVG_FILES (dist/tsvg-libs.js): the built-in libraries bundled by URL, for pages that cannot fetch (claude.ai artifacts)
        const reg = root.TSVG_FILES || {};
        const o = { base: this.base, fetchText: async (u) => { if (typeof reg[u] === 'string') return reg[u]; const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); } };
        const libs = await TSVG.loadLibs(xml, o); const f = TSVG.flatten(xml, libs, o);
        if (f.errors.length) throw new Error(f.errors[0]);
        const blobOf = (e) => { const s = atob(e.b64); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([b], { type: e.type })); };
        for (const [p, u] of Object.entries(f.files)) if (!this.files[p]) this.files[p] = reg[u] && reg[u].b64 ? blobOf(reg[u]) : u;
        xml = f.xml;
      }
      const doc = TSVG.parse(xml);
      // web mode: libraries load before the first frame; without permission the player says so instead of drawing half a video
      let web = null;
      if (doc.web && !this.allowWeb) this.block('This video needs web mode.\nIt contains JavaScript, and this page does not allow that.');
      else if (doc.web) {
        try { if (!root.TSVGWeb) throw new Error('web mode needs web/tsvg-web.js on this page'); web = await root.TSVGWeb.load(doc, { url: (p) => this.url(p) }); }
        catch (e) { if (!this.doc) this.block('This video could not start.\n' + e.message); throw e; } // a reload that fails keeps the last good video
        this.block('');
      } else this.block('');
      if (this.web) this.web.dispose(); this.web = web; this.dropSound();
      this.xml = xml; // the flattened document (saveWithVoice writes it back)
      this.doc = doc; this.opts = Object.assign(TSVG.defaults(doc), this.keepOpts(doc));
      for (const [id, a] of Object.entries(doc.assets)) {
        if (a.type === 'video') { // a <video> clip: an element the frame drives (seek when paused, play in sync when playing)
          if (!this.images[a.src]) this.images[a.src] = this.makeVideo(a.src);
          this.images[id] = this.images[a.src];
          if (a.poster && !this.images[a.poster]) { const im = new Image(); im.onload = () => this.draw(); im.src = this.url(a.poster); this.images[a.poster] = im; }
          continue;
        }
        if (a.type !== 'image') continue;
        if (!this.images[a.src]) { const im = new Image(); im.onload = () => this.draw(); im.src = this.url(a.src); this.images[a.src] = im; }
        this.images[id] = this.images[a.src];
      }
      this.syncLines();
      await Promise.race([this.loadFonts(), new Promise((r) => setTimeout(r, 3000))]);
      if (this.web) await this.web.prepare(this.doc, this.opts, this.layout());
      this.t = Math.min(this.t, this.tl.duration);
      this.buildTicks(); this.syncLines(); this.renderMenu(); this.draw();
      if (this.controls) { this.q('[data-a=voice]').classList.toggle('hidden', !this.lines.length); if (root.speechSynthesis && !this._vc) { this._vc = 1; speechSynthesis.addEventListener('voiceschanged', () => this.renderMenu()); } }
      if (this.playing) this.ensureAudio().then(() => this.syncAudio(true));
      return doc;
    }
    // show a message in place of the video ('' = show the video)
    block(msg) { this.blocked = msg; this.q('.notice').textContent = msg; this.p.classList.toggle('blocked', !!msg); if (msg && this.playing) this.pause(); }
    // one <video> element per clip node (two nodes may show the same file at different times)
    makeVideo(path) {
      const pl = this; const pool = new Map();
      const make = () => {
        const el = document.createElement('video');
        el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); el.src = this.url(path);
        el.addEventListener('seeked', () => { if (!pl.playing) pl.draw(); });
        el.addEventListener('loadeddata', () => pl.draw());
        const v = { el, used: 0 }; (pl.videos = pl.videos || []).push(v); return v;
      };
      return { frame(ct, rate, vol, n) {
        const key = n ? (n.line || 0) + '|' + n.a.start + '|' + n.a.rate : '';
        let v = pool.get(key); if (!v) { v = make(); pool.set(key, v); }
        const el = v.el; v.used = pl.drawId;
        if (pl.thumbing) return el.readyState >= 2 ? el : null; // scrub previews never seek the real clip
        el.muted = !(vol > 0) || pl.muted; el.volume = Math.min(1, Math.max(0, (vol || 0) * pl.volume)); el.playbackRate = (rate || 1) * pl.rate;
        const d = el.currentTime - ct;
        if (pl.playing) { if (el.paused) { el.currentTime = ct; el.play().catch(() => {}); } else if (Math.abs(d) > 0.3) el.currentTime = ct; }
        else { if (!el.paused) el.pause(); if (Math.abs(d) > 0.03 && !el.seeking) el.currentTime = ct; }
        return el.readyState >= 2 ? el : null;
      } };
    }
    // .tsvg.zip bytes (or a URL to .tsvg / .tsvg.zip)
    async loadPackage(bytes) {
      const files = await root.TSVGZip.read(bytes);
      for (const u of Object.values(this.files)) if (String(u).startsWith('blob:')) URL.revokeObjectURL(u);
      this.files = {}; this.images = {}; this.loadedFonts = new Set(); for (const v of this.videos || []) { v.el.pause(); v.el.removeAttribute('src'); } this.videos = []; if (this.clipEls) { for (const ce of this.clipEls.values()) ce.el.pause(); this.clipEls.clear(); }
      for (const [path, data] of files) if (path !== root.TSVGZip.MAIN) this.files[path] = URL.createObjectURL(new Blob([data], { type: mimeOf(path) }));
      const EV = 'voice/tiny-voca/'; // tsvg pack --embed-voice: tiny-voca's files inside the package
      if (this.files[EV + 'voice.js']) { Player.embeddedVoice = {}; for (const p of Object.keys(this.files)) if (p.startsWith(EV)) Player.embeddedVoice[p.slice(EV.length)] = this.files[p]; }
      return this.load(root.TSVGZip.text(files.get(root.TSVGZip.MAIN)));
    }
    async open(url) {
      const r = await fetch(url); if (!r.ok) throw new Error('fetch ' + url + ': ' + r.status);
      const b = new Uint8Array(await r.arrayBuffer());
      if (root.TSVGZip && root.TSVGZip.isZip(b)) return this.loadPackage(b);
      this.base = new URL(url, this.base).href; return this.load(new TextDecoder().decode(b));
    }
    async loadFonts() {
      if (typeof FontFace === 'undefined') return;
      await Promise.all(this.doc.fonts.map(async (f) => {
        const key = f.family + '|' + f.weight + '|' + f.style + '|' + f.src; if (this.loadedFonts.has(key)) return;
        try { const ff = new FontFace(f.family, 'url(' + JSON.stringify(this.url(f.src)) + ')', { weight: f.weight, style: f.style }); await ff.load(); document.fonts.add(ff); this.loadedFonts.add(key); }
        catch (e) { console.warn('font', f.family, e); }
      }));
    }
    keepOpts(doc) { const o = {}; if (this.opts) for (const op of doc.options) if (this.opts[op.id] && op.choices.some((c) => c.id === this.opts[op.id])) o[op.id] = this.opts[op.id]; return o; }

    // ── web mode sound ──
    // the script's sound(ac): made in the background once per run of the script, then one more clip on the bus "script"
    makeSound() {
      const run = this.web.key; if (this.soundRun === run) return;
      this.dropSound(); this.soundRun = run;
      const p = this.web.sound(); if (!p) return;
      const done = this.soundWait = p.then((s) => { if (this.soundRun !== run) return; this.soundUrl = URL.createObjectURL(s.blob); this.refreshClips(); },
        (e) => { if (this.soundRun !== run) return; console.error(e); this.soundErr = 'no sound: ' + e.message; if (!this.playing) this.draw(); })
        .then(() => { if (this.soundWait === done) this.soundWait = null; });
    }
    dropSound() { const u = this.soundUrl; this.soundRun = this.soundWait = this.soundUrl = null; this.soundErr = ''; if (u) { this.refreshClips(); URL.revokeObjectURL(u); } }
    refreshClips() { if (this.clipEls && this.doc) { this.buildClips(); this.applyMix(); this.syncAudio(true); } }
    // ── audio ──
    // One <audio> element per clip, routed through WebAudio bus gains (voice / music / sfx / custom) into a
    // master gain (the volume control). Speed belongs to the player, like any video: every element plays
    // at the player's rate, pitch preserved.
    async ensureAudio() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!this.ac && AC) { this.ac = new AC(); this.master = this.ac.createGain(); this.master.connect(this.ac.destination); this.buses = {}; }
      if (this.ac && this.ac.state === 'suspended') await this.ac.resume().catch(() => {});
      this.buildClips(); this.applyMix();
    }
    bus(name) { if (!this.buses[name]) { const g = this.ac.createGain(); g.connect(this.master); this.buses[name] = g; } return this.buses[name]; }
    buildClips() {
      const want = new Map();
      for (const c of TSVG.audioPlan(this.doc, this.opts).clips) { const path = TSVG.assetPath(this.doc, c.src); if (path) want.set(c.bus + '|' + path + '|' + c.start, Object.assign({}, c, { path })); }
      if (this.soundUrl) want.set('script|' + this.soundUrl, { bus: 'script', src: this.soundUrl, path: this.soundUrl, start: 0, vol: 1 });
      this.clipEls = this.clipEls || new Map();
      for (const [k, ce] of this.clipEls) if (!want.has(k)) { ce.el.pause(); if (ce.clip.bus === 'script') ce.el.removeAttribute('src'); this.clipEls.delete(k); } // the script's clip can be large: let go of it
      for (const [k, c] of want) {
        if (this.clipEls.has(k)) continue;
        const url = this.url(c.path); const el = new Audio();
        el.preload = 'auto'; el.loop = !!c.loop; el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = true;
        const u = new URL(url, location.href); // file:// media is cross-origin to WebAudio (it would play silent): use element volume
        const local = /^(blob|data):/.test(url) || (u.protocol !== 'file:' && u.origin === location.origin);
        el.src = url;
        const ce = { el, clip: c, gain: null };
        // cross-origin media without CORS would play silent through WebAudio: keep those on element volume
        if (this.ac && local) { try { const src = this.ac.createMediaElementSource(el); const g = this.ac.createGain(); g.gain.value = c.vol == null ? 1 : c.vol; src.connect(g); g.connect(this.bus(c.bus)); ce.gain = g; } catch (e) {} }
        el.addEventListener('loadedmetadata', () => this.syncLines());
        // when the duration is unknown (streams, servers without ranges), 'ended' tells us where the clip stops
        el.addEventListener('ended', () => { if (!c.loop) ce.endedAt = c.start + el.currentTime; });
        this.clipEls.set(k, ce);
      }
    }
    applyMix() {
      const out = this.muted ? 0 : this.volume;
      if (this.master) this.master.gain.setTargetAtTime(out, this.ac.currentTime, 0.03);
      if (!this.clipEls) return;
      const mix = (this.doc && this.doc.mixes[this.opts.mix]) || {};
      const gainOf = (b) => (mix[b] == null ? 1 : mix[b]);
      this.duckK = null; // re-apply ducking on the next sync
      if (this.ac) for (const b in this.buses) this.buses[b].gain.setTargetAtTime(gainOf(b), this.ac.currentTime, 0.05);
      for (const ce of this.clipEls.values()) if (!ce.gain) ce.el.volume = Math.min(1, Math.max(0, (ce.clip.vol == null ? 1 : ce.clip.vol) * gainOf(ce.clip.bus) * out));
    }
    // keep every element where the timeline says it should be; called each frame while playing
    syncAudio(force) {
      if (!this.clipEls) return;
      // ducking: the music bus dips while a line is spoken (mix duck=…)
      const mix = (this.doc && this.doc.mixes[this.opts.mix]) || {};
      if (mix.duck != null) {
        if (!this.duckLines || this.duckKey !== JSON.stringify(this.opts)) { this.duckLines = TSVG.sayLines(this.doc, this.opts); this.duckKey = JSON.stringify(this.opts); }
        const k = TSVG.duckAt(this.doc, this.opts, this.t, this.duckLines);
        if (this.duckK == null || Math.abs(k - this.duckK) > 0.01) { this.duckK = k; const g = (mix.music == null ? 1 : mix.music) * k; if (this.ac && this.buses.music) this.buses.music.gain.setTargetAtTime(g, this.ac.currentTime, 0.04); for (const ce of this.clipEls.values()) if (!ce.gain && ce.clip.bus === 'music') ce.el.volume = Math.min(1, Math.max(0, (ce.clip.vol == null ? 1 : ce.clip.vol) * g * (this.muted ? 0 : this.volume))); }
      }
      for (const ce of this.clipEls.values()) {
        const el = ce.el, c = ce.clip, d = el.duration, known = isFinite(d) && d > 0;
        let local = this.t - c.start; if (c.loop && known && local >= 0) local %= d;
        const active = this.playing && local >= 0 && (c.loop || (known ? local < d - 0.02 : !(ce.endedAt != null && this.t >= ce.endedAt - 0.02)));
        if (!active) { if (!el.paused) el.pause(); continue; }
        if (el.playbackRate !== this.rate) el.playbackRate = this.rate;
        if (el.paused) { try { el.currentTime = local; } catch (e) {} el.play().catch(() => {}); }
        else if (force || Math.abs(el.currentTime - local) > 0.2) el.currentTime = local;
      }
    }
    stopAudio() { this.syncAudio(); if (root.speechSynthesis) speechSynthesis.cancel(); }
    // spoken lines without a baked clip use on-device TTS when a voice exists for the language
    ttsCross(prev, now) {
      if (!root.speechSynthesis || this.muted || this.ttsVoice === 'off') return;
      const mix = this.doc.mixes[this.opts.mix]; if (mix && mix.voice === 0) return;
      for (const l of this.lines) if (!l.clip && prev < l.start && l.start <= now) {
        const vs = speechSynthesis.getVoices(); const v = vs.find((v) => v.voiceURI === this.ttsVoice) || vs.find((v) => v.lang.toLowerCase().startsWith(l.lang)); if (!v) continue;
        const u = new SpeechSynthesisUtterance(l.text); u.voice = v; u.lang = v.lang; u.rate = this.rate; u.volume = this.volume; speechSynthesis.speak(u);
      }
    }
    // ── voice: browser speech voices, or generate clips in this browser (Kokoro / tiny-voca) for every spoken line ──
    voiceRow() {
      const lang = this.opts.lang || 'en', g = this.gen;
      const vs = root.speechSynthesis ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang)) : [];
      const made = this.lines.length && this.lines.every((l) => l.clip);
      if (this._dl == null) { this._dl = 0; canDownload().then((ok) => { this._dl = ok; this.renderMenu(); }); } // Kokoro only where it can download
      const choices = Object.entries(VOICE_ENGINES).filter(([id]) => id !== 'kokoro' || this._dl === true).map(([id, e]) => ({ id: 'gen:' + id, label: (made && this.genEngine === id ? 'Made with ' : 'Generate with ') + e.label }))
        .concat(vs.slice(0, 12).map((v) => ({ id: v.voiceURI, label: 'Browser: ' + v.name })), made ? [] : [{ id: 'off', label: 'Captions only (no voice)' }], made && this.genEngine ? [{ id: 'save', label: 'Save video with this voice (.tsvg.zip)' }] : []);
      const cur = g ? g.msg : made ? (this.genEngine ? VOICE_ENGINES[this.genEngine].label.split(' ')[0] : 'Recorded') : this.ttsVoice === 'off' ? 'Captions only' : (vs.find((v) => v.voiceURI === this.ttsVoice) || vs[0] || { name: 'None' }).name;
      const note = g ? g.msg : this.genErr ? this.genErr : made ? 'Every line has a voice clip.' : vs.length ? 'Lines without a clip are read by your browser\'s voice. Generate makes natural voice clips in this browser (nothing is uploaded).' : 'Your browser has no voice for this language. Generate makes voice clips in this browser (nothing is uploaded).';
      return { id: '__voice', label: 'Voice', cur, note, choices, val: made && this.genEngine ? 'gen:' + this.genEngine : this.ttsVoice || (vs[0] && vs[0].voiceURI) };
    }
    // speak every line of the current language with engine (kokoro | voca); clips become blob URLs, <voices> entries
    // join the document (scene timing follows them). Returns { 'key|lang': { src, dur, hash, engine } } (what tsvg bake writes).
    async generateVoices(name) {
      const eng = VOICE_ENGINES[name]; if (!eng || this.gen) return;
      const lang = this.opts.lang || 'en', ENGINE = name + ':' + eng.voice, set = (msg, frac, sub) => { this.gen = { msg: msg + (frac != null ? ' ' + Math.round(frac * 100) + '%' : '') }; this.renderMenu(); if (this._toast === 'gen') this.progress(msg, frac, sub); };
      this.genErr = null;
      try {
        set('Getting the voice ready…', null, 'First time only; your browser keeps it after that.');
        const mb = (n) => (n / 1048576).toFixed(n < 10485760 ? 1 : 0);
        const speak = (Player.speakers[name] = Player.speakers[name] || eng.load((a, b, msg) => (msg ? set(msg, null, 'First time only; your browser keeps it after that.') : set('Downloading the voice…', a / b, mb(a) + ' of ' + mb(b) + ' MB · first time only'))));
        const fn = await speak.catch((e) => { delete Player.speakers[name]; throw e; });
        // caption chunks of one sentence ("b3.0", "b3.1"… with no full stop between them) are voiced together and cut
        // apart afterwards, so the voice keeps one intonation instead of ending every chunk like a sentence
        const lines = this.lines.slice(), out = {}, t0 = performance.now(), groups = [];
        for (const l of lines) {
          const g = groups[groups.length - 1], beat = (k) => k.replace(/\.\d+$/, '');
          if (fn.joined && g && beat(g[0].key) === beat(l.key) && /\.\d+$/.test(l.key) && !/[.!?…]["')\]]?$/.test(g[g.length - 1].speak.trim())) g.push(l); else groups.push([l]);
        }
        let i = 0;
        for (const g of groups) {
          const el = (performance.now() - t0) / 1000, left = i ? Math.ceil((el / i) * (lines.length - i)) : 0;
          set('Making the voice…', i / lines.length, `Line ${i + 1} of ${lines.length}` + (left ? ` · about ${left < 60 ? left + ' s' : Math.ceil(left / 60) + ' min'} left` : ''));
          const whole = g.map((l) => l.speak.trim()).join(' ');
          const hashes = await Promise.all(g.map(async (l, k) => (await sha1(name + '|' + eng.voice + '|' + (g.length > 1 ? whole + '#' + k : l.speak))).slice(0, 10))); // single lines: same hash as tsvg bake
          const paths = hashes.map((h) => 'tts/' + h + '.wav');
          if (paths.some((p) => !Player.clipDur[p] || !this.files[p])) {
            const rs = g.length > 1 ? await fn.joined(g.map((l) => l.speak.trim())) : [await fn(g[0].speak)];
            rs.forEach((r, k) => { this.files[paths[k]] = URL.createObjectURL(wavBlob(r.samples, r.rate)); Player.clipDur[paths[k]] = r.samples.length / r.rate; });
          }
          g.forEach((l, k) => { out[l.key + '|' + lang] = this.doc.voices[l.key + '|' + lang] = { src: paths[k], dur: Player.clipDur[paths[k]], hash: hashes[k], engine: ENGINE }; });
          i += g.length;
        }
        if (this.doc.views) this.doc.views.clear(); // re-time scenes to the new clips
        this.genEngine = name; this.gen = null;
        this.t = Math.min(this.t, this.tl.duration); this.buildTicks(); this.syncLines(); if (this.ac) { this.buildClips(); this.syncAudio(true); }
        this.renderMenu(); this.draw(); return out;
      } catch (e) {
        this.gen = null;
        // engines word a blocked download a dozen ways: ask the page instead (claude.ai artifacts refuse every fetch)
        const blocked = name !== 'voca' && !(await canDownload());
        this.genErr = blocked ? 'This page can\'t download the ' + eng.label.split(' (')[0] + ' voice (claude.ai artifacts block it). Try Quick voice instead.' : 'Voice: ' + (e && e.message || e);
        this.renderMenu(); throw e;
      }
    }
    // the video as a .tsvg.zip with the voice clips made in this browser: main.tsvg gets a <voices> block (as tsvg bake
    // writes it) and every file it uses rides along. Returns the bytes; downloads them unless download === false.
    async saveWithVoice({ download = true, name } = {}) {
      const vs = Object.entries(this.doc.voices).sort();
      const block = '<voices>\n' + vs.map(([k, v]) => { const i = k.lastIndexOf('|'); return `    <voice say="${esc(k.slice(0, i))}" lang="${esc(k.slice(i + 1))}" src="${esc(v.src)}" dur="${(+v.dur).toFixed(2)}" hash="${esc(v.hash || '')}" engine="${esc(v.engine || '')}"/>`; }).join('\n') + '\n  </voices>';
      let xml = this.xml.replace(/<voices\b[\s\S]*?<\/voices>|<voices\s*\/>/, () => block);
      if (xml === this.xml && !/<voices\b/.test(xml)) xml = xml.replace(/\n?<\/tsvg>\s*$/, () => '\n  ' + block + '\n</tsvg>\n');
      const paths = new Set(Object.keys(this.files).filter((p) => p !== 'index.html' && !p.startsWith('voice/tiny-voca/'))); // the old index.html would play the voiceless copy; an embedded voice is done once every line has a clip
      for (const m of xml.matchAll(/\b(?:src|poster)="([^"]+)"/g)) if (!/^(?:[a-z][\w+.-]*:|#|\/\/)/i.test(m[1]) && !m[1].includes('..')) paths.add(m[1]);
      const entries = [{ path: root.TSVGZip.MAIN, data: xml }];
      await Promise.all([...paths].map(async (p) => {
        const u = this.files[p] || new URL(p, this.base || location.href).href;
        try { const r = await fetch(u); if (r.ok) entries.push({ path: p, data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { /* a file this page can't reach: left out */ }
      }));
      const bytes = root.TSVGZip.write(entries);
      if (download && typeof document !== 'undefined') {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
        a.download = name || ((this.doc.title || 'video').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'video') + '.tsvg.zip';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }
      return bytes;
    }
    // first play of a video with lines that have no clip: a centred card to pick the voice before it starts
    voicePrompt() {
      // tiny-voca is the one engine that runs everywhere (claude.ai artifacts too); Kokoro stays in the Voice menu where it can download
      const captions = () => { this.ttsVoice = 'off'; this.toast(); this.play(); };
      this.toast('This video has narration. Pick a voice:', [
        ['go', Player.embeddedVoice ? 'Voice · tiny-voca (in this video)' : 'Voice · tiny-voca (~32 MB, once)', () => this.makeVoice('voca')],
        ['', 'Captions only', captions],
      ], 0, captions);
    }
    async makeVoice(name) {
      this._toast = 'gen'; this.toast(null); this.progress('Getting the voice ready…', null);
      const go = () => { this.toast(); this.play(); };
      try { await this.generateVoices(name); this._toast = null; this.toast(); this.play(); }
      catch (e) { this._toast = null; this.toast(this.genErr || String(e), [['go', 'Play with captions', go], ['', 'Choose voice', () => { this.toast(); this.openMenu('__voice'); }]], 0, go); }
    }
    // progress card: text, a bar (frac 0–1, or null = still working) and a small line under it
    progress(text, frac, sub) {
      const el = this.q('.toast');
      if (!el.querySelector('.bar')) this.toast(text, []), el.querySelector('.t').insertAdjacentHTML('afterend', '<div class="bar"><i></i></div><span class="sub"></span>');
      el.querySelector('.t').textContent = text; el.querySelector('.sub').textContent = sub || '';
      el.querySelector('.bar').classList.toggle('ind', frac == null); el.querySelector('.bar i').style.width = frac == null ? '' : Math.round(frac * 100) + '%';
    }
    // toast(text, [[cls, label, fn]…], hideAfterMs, onClose): a card in the middle of the player; toast() hides it
    toast(text, buttons, ms, onClose) {
      const el = this.q('.toast'); clearTimeout(this._toastT);
      if (text == null) { el.classList.remove('on'); return; }
      if (buttons !== undefined || !el.classList.contains('on')) {
        el.innerHTML = `<span class="t"></span>` + (buttons || []).map((b, i) => `<button class="${b[0]}" data-i="${i}">${esc(b[1])}</button>`).join('') + (ms ? '' : `<button class="x" data-i="x" aria-label="Dismiss">✕</button>`);
        el.onclick = (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.i === 'x') return onClose ? onClose() : this.toast(); buttons[+b.dataset.i][2](); };
        el.onpointerdown = (e) => e.stopPropagation();
      }
      el.querySelector('.t').textContent = text; el.classList.add('on');
      if (ms) this._toastT = setTimeout(() => el.classList.remove('on'), ms);
    }
    setVolume(v) { this.volume = Math.min(1, Math.max(0, v)); if (this.volume > 0) this.muted = false; this.applyMix(); this.ui(); }
    toggleMute() { this.muted = !this.muted; if (!this.muted && this.volume === 0) this.volume = 0.5; this.applyMix(); this.ui(); }

    // ── transport ──
    async play() {
      if (this.blocked) return;
      if (this.controls && !this._asked && this.lines.some((l) => !l.clip)) { this._asked = true; return this.voicePrompt(); }
      if (this.t >= this.tl.duration - 0.05) this.t = 0;
      this.playing = true; this.p.classList.add('playing'); await this.ensureAudio();
      if (this.soundWait) { // the script's sound is not ready yet: start both together
        const id = this.playId = (this.playId || 0) + 1; this.toast('Preparing the sound…', []); await this.soundWait; this.toast();
        if (!this.playing || id !== this.playId) return;
      }
      this.clock = performance.now(); this.syncAudio(true); this.loop(); this.ui(); this.showControls(false);
    }
    pause() { this.playing = false; this.p.classList.remove('playing'); this.stopAudio(); this.ui(); this.showControls(true); }
    toggle() { this.playing ? this.pause() : this.play(); }
    seek(t) { this.t = Math.min(this.tl.duration, Math.max(0, t)); if (this.playing) { this.clock = performance.now(); this.syncAudio(true); } this.draw(); }
    setRate(r) { this.rate = +r; this.syncAudio(true); this.ui(); }
    loop() {
      if (!this.playing) return;
      const now = performance.now(); const prev = this.t;
      this.t += ((now - this.clock) / 1000) * this.rate; this.clock = now;
      this.ttsCross(prev, this.t); this.syncAudio();
      if (this.t >= this.tl.duration) { this.t = this.tl.duration; this.draw(); return this.pause(); }
      this.draw(); requestAnimationFrame(() => this.loop());
    }

    layout() {
      const L = this.doc.layouts; const want = this.layoutPref;
      if (want !== 'auto') return L.find((l) => l.id === want) || L[0];
      const r = this.el.clientWidth / Math.max(1, this.el.clientHeight);
      return L.slice().sort((a, b) => Math.abs(Math.log(a.w / a.h / r)) - Math.abs(Math.log(b.w / b.h / r)))[0];
    }
    syncLines() {
      this.lines = TSVG.sayLines(this.doc, this.opts);
      for (const l of this.lines) { const ce = l.clip && this.clipEls && [...this.clipEls.values()].find((x) => x.clip.path === TSVG.assetPath(this.doc, l.clip)); if (ce && isFinite(ce.el.duration)) l.dur = ce.el.duration + 0.3; }
    }

    draw() {
      if (!this.doc) return;
      const W = this.el.clientWidth, H = this.el.clientHeight; const L = this.layout(); const ctx = this.ctx;
      // web mode: while the script loads its textures and models the last picture stays, then this draws again
      const wait = this.web && !this.blocked && this.web.prepare(this.doc, this.opts, L);
      if (this.web && !this.blocked && !wait) this.makeSound();
      if (wait) { if (this.waiting !== wait) { this.waiting = wait; wait.then(() => { if (this.waiting === wait) { this.waiting = null; this.draw(); } }); } return; }
      // never more than MAX_DENSITY canvas pixels per layout unit: a 1920-wide video on a 3456-pixel Retina screen
      // would paint 3.2× the pixels the document has, for no visible gain (and every frame pays for them)
      const fitK = Math.min(W / L.w, H / L.h) || 1;
      const dpr = Math.max(1, Math.min(root.devicePixelRatio || 1, (MAX_DENSITY * Math.max(1, this.zoom)) / fitK));
      if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) { this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      if (this.blocked) return;
      const s = Math.min(W / L.w, H / L.h) * dpr * this.zoom;
      const ox = (W * dpr - L.w * s) / 2 + this.panX * dpr, oy = (H * dpr - L.h * s) / 2 + this.panY * dpr;
      ctx.setTransform(s, 0, 0, s, ox, oy);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.w, L.h); ctx.clip();
      this.drawId = (this.drawId || 0) + 1;
      try { const fr = TSVG.renderFrame(ctx, this.doc, this.t, this.opts, L, this.images, this.web); this.shown = fr && fr.texts ? fr.texts.join('').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') : ''; this.err = null; } catch (e) { this.err = e; console.error(e); }
      for (const v of this.videos || []) if (v.used !== this.drawId && !v.el.paused) v.el.pause(); // clips off screen stop
      ctx.restore();
      this.q('.err').textContent = this.err ? 'render error: ' + this.err.message : this.soundErr || '';
      const narrow = W < 600;
      this.p.classList.toggle('narrow', narrow); this.p.classList.toggle('wide', !narrow); this.p.classList.toggle('short', H < 340);
      this.p.style.setProperty('--ccs', Math.max(12, Math.min(22, W * 0.024)) + 'px');
      this.p.style.setProperty('--ccb-show', (narrow ? 84 : 78) + 'px');
      this.p.classList.toggle('zoomed', this.zoom > 1.01);
      this.ui();
    }
    thumb(t) {
      const c = this.q('.tip canvas'); const L = this.layout(); const w = L.w > L.h ? 176 : 96; const h = Math.round((w * L.h) / L.w);
      c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
      const ctx = c.getContext('2d'); ctx.setTransform((w * 2) / L.w, 0, 0, (w * 2) / L.w, 0, 0);
      this.thumbing = true; try { TSVG.renderFrame(ctx, this.doc, t, this.opts, L, this.images, this.web); } catch (e) {} this.thumbing = false;
    }

    ui() {
      if (!this.doc || !this.controls) return;
      const d = this.tl.duration, k = d ? this.t / d : 0, ended = !this.playing && this.t >= d - 0.05;
      this.q('.fill').style.width = k * 100 + '%'; this.q('.knob').style.left = k * 100 + '%';
      this.q('.track').setAttribute('aria-valuenow', Math.round(this.t)); this.q('.track').setAttribute('aria-valuemax', Math.round(d));
      this.q('.time').textContent = fmtT(this.t) + ' / ' + fmtT(d);
      const icon = this.playing ? 'pause' : ended ? 'replay' : 'play'; const label = this.playing ? 'Pause' : ended ? 'Replay' : 'Play';
      for (const b of this.sr.querySelectorAll('[data-a=play],[data-a=play2]')) { if (b.dataset.icon !== icon) { b.innerHTML = svg(icon); b.dataset.icon = icon; } b.setAttribute('aria-label', label); b.dataset.state = this.playing ? 'playing' : 'paused'; }
      this.q('[data-a=rate]').textContent = (this.rate === 1 ? '1' : String(this.rate)) + '×';
      this.p.classList.toggle('cc-on', this.cc);
      const vi = this.muted || this.volume === 0 ? 'mute' : this.volume < 0.5 ? 'volLow' : 'vol';
      const mb = this.q('[data-a=mute]'); if (mb.dataset.icon !== vi) { mb.innerHTML = svg(vi); mb.dataset.icon = vi; }
      mb.setAttribute('aria-label', this.muted ? 'Unmute (m)' : 'Mute (m)');
      const vr = this.q('.vol input'); if (this.sr.activeElement !== vr) vr.value = this.muted ? 0 : this.volume;
      const fsOn = !!(document.fullscreenElement || document.webkitFullscreenElement) || this.el.classList.contains('tsvgp-pfs');
      const fb = this.q('[data-a=fs]'); const fi = fsOn ? 'exitFull' : 'full'; if (fb.dataset.icon !== fi) { fb.innerHTML = svg(fi); fb.dataset.icon = fi; }
      const ch = this.tl.chapters.filter((c) => c.t <= this.t + 1e-6).pop();
      this.q('.chap').textContent = ch ? '· ' + this.str(ch.label) : '';
      const line = this.cc && this.lines.find((l) => this.t >= l.start && this.t < l.start + l.dur);
      const cc = this.q('.cc'); const want = line && !this.burned(line.text) ? line.text : '';
      if (cc.dataset.text !== want) { cc.dataset.text = want; cc.innerHTML = want ? '<span></span>' : ''; if (want) cc.firstChild.textContent = want; }
      this.q('.zoomtag').textContent = 'Zoom ' + this.zoom.toFixed(1) + '× · tap to reset';
    }
    // the frame already draws this line (captions burned in by the document): the CC box would cover it
    burned(text) {
      const words = String(text).toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);
      if (words.length < 3 || !this.shown) return false;
      return this.shown.includes(words.slice(0, 5).join(''));
    }
    str(v) { return v && v[0] === '@' ? TSVG.value(v, TSVG.makeEnv(this.doc, this.opts, this.doc.layouts[0], 0), this.doc) : v; }

    // controls overlay: shown while paused; while playing, shown on demand and hidden after a few seconds
    showControls(on) {
      if (!this.controls) return;
      clearTimeout(this._hide);
      const keep = !this.playing || this.p.classList.contains('menu-open') || this._dragging;
      if (on || keep) {
        this.p.classList.add('show');
        if (this.playing && !keep) this._hide = setTimeout(() => this.showControls(false), 3000);
      } else this.p.classList.remove('show');
    }

    buildTicks() { if (this.controls) this.q('.ticks').innerHTML = this.tl.chapters.filter((c) => c.t > 0).map((c) => `<div class="tick" style="left:${(c.t / this.tl.duration) * 100}%"></div>`).join(''); }

    // settings menu: a list of rows (Speed ›, Captions, each document option ›, Layout ›), each opening a submenu
    menuRows() {
      const rows = [{ id: '__rate', label: 'Playback speed', cur: this.rate === 1 ? 'Normal' : this.rate + '×', choices: SPEEDS.map((r) => ({ id: String(r), label: r === 1 ? 'Normal' : r + '×' })), val: String(this.rate) },
        { id: '__cc', label: 'Captions', cur: this.cc ? 'On' : 'Off', choices: [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }], val: this.cc ? 'on' : 'off' }];
      for (const o of this.doc.options) { const c = o.choices.find((x) => x.id === this.opts[o.id]); rows.push({ id: o.id, label: this.str(o.label), cur: c ? this.str(c.label) : this.opts[o.id], choices: o.choices.map((x) => ({ id: x.id, label: this.str(x.label) })), val: this.opts[o.id] }); }
      // chapters (0.10): jump to any chapter from the menu
      const chs = this.tl.chapters; if (chs.length > 1) { const cur = chs.filter((c) => c.t <= this.t + 1e-6).pop(); rows.unshift({ id: '__chapter', label: 'Chapters', cur: cur ? this.str(cur.label) : '', choices: chs.map((c, i) => ({ id: String(i), label: fmtT(c.t) + '  ' + this.str(c.label) })), val: cur ? String(chs.indexOf(cur)) : '' }); }
      if (this.lines.length) rows.push(this.voiceRow());
      if (this.doc.layouts.length > 1) rows.push({ id: '__layout', label: 'Layout', cur: this.layoutPref === 'auto' ? 'Auto' : this.layoutPref, choices: [{ id: 'auto', label: 'Auto (fit screen)' }].concat(this.doc.layouts.map((l) => ({ id: l.id, label: l.id + ' · ' + l.w + '×' + l.h }))), val: this.layoutPref });
      return rows;
    }
    renderMenu() {
      if (!this.controls || !this.doc) return;
      const m = this.q('.menu'); const rows = this.menuRows(); const sub = this.menuSub && rows.find((r) => r.id === this.menuSub);
      if (!sub) m.innerHTML = rows.map((r) => `<button class="item" role="menuitem" data-row="${esc(r.id)}"><span class="k">${esc(r.label)}</span><span class="v">${esc(r.cur)}</span>${svg('chevron')}</button>`).join('');
      else m.innerHTML = `<button class="item head" data-back="1">${svg('left')}<span class="k">${esc(sub.label)}</span></button>` +
        (sub.note ? `<div class="note">${esc(sub.note)}</div>` : '') + sub.choices.map((c) => `<button class="item${c.id === sub.val ? ' on' : ''}" role="menuitemradio" aria-checked="${c.id === sub.val}" data-g="${esc(sub.id)}" data-c="${esc(c.id)}"><span class="ck">${svg('check')}</span><span class="k">${esc(c.label)}</span></button>`).join('');
    }
    openMenu(sub) { this.menuSub = sub || null; this.menuDirect = !!sub; this.renderMenu(); this.q('.menu').classList.add('open'); this.p.classList.add('menu-open'); this.showControls(true); }
    closeMenu() { this.q('.menu').classList.remove('open'); this.p.classList.remove('menu-open'); this.menuSub = null; this.showControls(true); }
    setOption(g, c) {
      if (g === '__layout') { this.layoutPref = c; this.zoom = 1; this.panX = this.panY = 0; }
      else if (g === '__rate') { this.setRate(+c); }
      else if (g === '__cc') { this.cc = c === 'on'; }
      else if (g === '__voice') { if (c.startsWith('gen:')) { this.generateVoices(c.slice(4)).catch(() => {}); return; } if (c === 'save') { this.saveWithVoice().catch((e) => this.toast('Save: ' + (e && e.message || e), [], 4000)); return; } this.ttsVoice = c; }
      else if (g === '__chapter') { const ch = this.tl.chapters[+c]; if (ch) this.seek(ch.t); }
      else { this.opts[g] = c; this.t = Math.min(this.t, this.tl.duration); this.buildTicks(); this.syncLines(); if (g === 'mix') this.applyMix(); if (this.playing) this.ensureAudio().then(() => this.syncAudio(true)); }
      if (this.onOptions) this.onOptions(this.opts);
      this.renderMenu(); this.draw();
    }
    // zoom keeping the point (mx, my) — relative to the player centre — fixed on screen
    zoomAt(z, mx = 0, my = 0) {
      z = Math.min(12, Math.max(1, z)); const k = z / this.zoom;
      this.panX = mx - (mx - this.panX) * k; this.panY = my - (my - this.panY) * k; this.zoom = z;
      if (z === 1) this.panX = this.panY = 0; this.draw();
    }
    ripple(side) { const f = this.q('.ripple.' + side); f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(() => f.classList.remove('on'), 500); }
    fullscreen() {
      const doc = document, el = this.el;
      if (doc.fullscreenElement || doc.webkitFullscreenElement) return (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      if (el.classList.contains('tsvgp-pfs')) { el.classList.remove('tsvgp-pfs'); return this.draw(); }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) { const r = req.call(el); if (r && r.catch) r.catch(() => { el.classList.add('tsvgp-pfs'); this.draw(); }); }
      else { el.classList.add('tsvgp-pfs'); this.draw(); } // iPhone Safari: no element fullscreen, fill the viewport instead
    }

    wire() {
      const act = {
        play: () => this.toggle(), play2: () => this.toggle(),
        back: () => { this.seek(this.t - 10); this.ripple('l'); }, fwd: () => { this.seek(this.t + 10); this.ripple('r'); },
        cc: () => { this.cc = !this.cc; this.renderMenu(); this.ui(); },
        rate: () => this.openMenu('__rate'), voice: () => this.openMenu('__voice'), menu: () => (this.p.classList.contains('menu-open') ? this.closeMenu() : this.openMenu()),
        fs: () => this.fullscreen(), mute: () => this.toggleMute(),
      };
      this.sr.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); act[b.dataset.a](); this.showControls(true); }));
      const vr = this.q('.vol input');
      vr.addEventListener('input', (e) => { e.stopPropagation(); this.setVolume(+vr.value); this.showControls(true); });
      vr.addEventListener('pointerdown', (e) => e.stopPropagation());
      // menu
      const menu = this.q('.menu');
      menu.addEventListener('click', (e) => {
        e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.back) { this.menuSub = null; this.renderMenu(); }
        else if (b.dataset.row) { this.menuSub = b.dataset.row; this.menuDirect = false; this.renderMenu(); }
        else if (b.dataset.g) { this.setOption(b.dataset.g, b.dataset.c); if (b.dataset.c.startsWith('gen:')) return; this.menuSub = null; this.renderMenu(); if (this.menuDirect || this.p.classList.contains('narrow')) this.closeMenu(); }
      });
      this.q('.menu-bg').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.closeMenu(); });
      // scrubber: drag (mouse or touch) with a live preview frame; hover previews too
      const track = this.q('.track'); const tip = this.q('.tip');
      const at = (e) => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * this.tl.duration; };
      const preview = (t) => {
        const r = track.getBoundingClientRect(); tip.style.display = 'block'; this.thumb(t);
        const half = (tip.offsetWidth || 180) / 2; tip.style.left = Math.min(r.width - half, Math.max(half, (t / this.tl.duration) * r.width)) + 'px';
        const ch = this.tl.chapters.filter((c) => c.t <= t).pop(); tip.querySelector('span').textContent = fmtT(t) + (ch ? ' · ' + this.str(ch.label) : '');
      };
      track.addEventListener('pointerdown', (e) => { e.stopPropagation(); this._dragging = true; this.p.classList.add('drag'); track.setPointerCapture(e.pointerId); this.seek(at(e)); preview(at(e)); this.showControls(true); });
      track.addEventListener('pointermove', (e) => { const t = at(e); if (this._dragging) this.seek(t); if (this._dragging || e.pointerType === 'mouse') preview(t); });
      const end = () => { if (!this._dragging) return; this._dragging = false; this.p.classList.remove('drag'); tip.style.display = 'none'; this.showControls(true); };
      track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
      track.addEventListener('pointerleave', () => { if (!this._dragging) tip.style.display = 'none'; });
      track.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); this.seek(this.t + (e.key === 'ArrowLeft' ? -5 : 5)); } });
      // the video surface. Touch: tap shows/hides the controls, double-tap a side skips 10 s.
      // Mouse: click plays/pauses, double-click toggles fullscreen, moving shows the controls.
      // Pinch or Ctrl/⌘ + wheel zooms (re-rendered, never blurry); drag pans while zoomed. A plain wheel scrolls the page.
      const surface = this.p; let lastTap = 0, lastX = 0, pan = null, pinch = null; const pts = new Map();
      const inUi = (e) => e.composedPath().some((n) => n.classList && (n.classList.contains('hit') || n.classList.contains('menu') || n.classList.contains('zoomtag')));
      surface.addEventListener('pointerdown', (e) => {
        if (inUi(e)) return;
        pts.set(e.pointerId, e);
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: this.zoom }; pan = null; }
        else pan = { x: e.clientX, y: e.clientY, px: this.panX, py: this.panY, moved: false, type: e.pointerType };
      });
      surface.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' && !pts.size) { this.showControls(true); return; }
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
        if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; this.zoom = Math.min(12, Math.max(1, (pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) / pinch.d)); if (this.zoom === 1) this.panX = this.panY = 0; this.draw(); return; }
        if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (Math.abs(dx) + Math.abs(dy) > 6) pan.moved = true; if (this.zoom > 1 && pan.moved) { this.panX = pan.px + dx; this.panY = pan.py + dy; this.draw(); } }
      });
      const up = (e) => {
        if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
        if (pinch) { if (!pts.size) pinch = null; return; }
        if (!pan || pan.moved || e.type === 'pointercancel') { pan = null; return; }
        const r = this.el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const now = performance.now(); const type = pan.type; pan = null;
        if (type === 'mouse') { // click = play/pause, double-click = fullscreen
          if (now - lastTap < 300) { clearTimeout(this._tap); act.fs(); lastTap = 0; return; }
          lastTap = now; clearTimeout(this._tap);
          this._tap = setTimeout(() => { if (this.p.classList.contains('menu-open')) this.closeMenu(); else { this.toggle(); this.showControls(true); } }, 220);
          return;
        }
        // touch / pen
        const side = x < 0.35 ? 'l' : x > 0.65 ? 'r' : '';
        if (side && now - lastTap < 320 && Math.abs(x - lastX) < 0.25) { clearTimeout(this._tap); side === 'l' ? act.back() : act.fwd(); lastTap = now; lastX = x; return; }
        lastTap = now; lastX = x; clearTimeout(this._tap);
        this._tap = setTimeout(() => {
          if (this.p.classList.contains('menu-open')) return this.closeMenu();
          if (this.p.classList.contains('show') && this.playing) this.showControls(false); else this.showControls(true);
        }, side ? 300 : 0);
      };
      surface.addEventListener('pointerup', up); surface.addEventListener('pointercancel', up);
      surface.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && this.playing && !this.p.classList.contains('menu-open')) { clearTimeout(this._hide); this._hide = setTimeout(() => this.showControls(false), 600); } });
      // Only a pinch (trackpads send it as wheel + ctrlKey) or Ctrl/⌘ + wheel zooms; a plain wheel scrolls
      // the page, so a player embedded in a long page never traps the scroll.
      this.canvas.addEventListener('wheel', (e) => {
        if (!(e.ctrlKey || e.metaKey) || Math.abs(e.deltaY) < 0.01) return;
        e.preventDefault(); const r = this.el.getBoundingClientRect();
        this.zoomAt(this.zoom * Math.exp(-e.deltaY / 400), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      }, { passive: false });
      this.q('.zoomtag').addEventListener('click', (e) => { e.stopPropagation(); this.zoomAt(1); });
      for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => this.draw());
      this.el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.p.classList.contains('menu-open')) { e.preventDefault(); e.stopPropagation(); return this.closeMenu(); }
        if (e.key === 'Escape' && this.el.classList.contains('tsvgp-pfs')) { e.preventDefault(); return this.fullscreen(); }
        const k = { ' ': 'play', k: 'play', j: 'back', ArrowLeft: 'back', l: 'fwd', ArrowRight: 'fwd', c: 'cc', f: 'fs', m: 'mute' }[e.key];
        if (k) { e.preventDefault(); act[k](); this.showControls(true); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.setVolume((this.muted ? 0 : this.volume) + (e.key === 'ArrowUp' ? 0.1 : -0.1)); this.showControls(true); }
        else if (e.key === '>' || e.key === '<') { const i = SPEEDS.indexOf(this.rate); const n = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, (i < 0 ? 3 : i) + (e.key === '>' ? 1 : -1)))]; this.setRate(n); this.renderMenu(); }
        else if (/^[0-9]$/.test(e.key)) this.seek((this.tl.duration * +e.key) / 10);
      });
    }
  }
  function mimeOf(p) {
    const e = (p.split('.').pop() || '').toLowerCase();
    return { ogg: 'audio/ogg', opus: 'audio/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', js: 'text/javascript' }[e] || 'application/octet-stream';
  }
  Player.speakers = {}; Player.clipDur = {}; // per page: engines load once, clips are reused across documents
  // in-browser TTS engines, loaded on demand from jsdelivr (Kokoro: same model, voice and hash as `tsvg bake`)
  const KOKORO_ESM = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm'; // a variable: JSR refuses literal https: imports, this one resolves at run time
  const VOICE_CDN = 'https://cdn.jsdelivr.net/npm/@dixitram/tsvg-voice@0.1.0/', ORT_DIST = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.2/dist/', PYODIDE = 'https://cdn.jsdelivr.net/npm/pyodide@0.26.4/';
  // can this page download (models fetched at run time)? claude.ai artifacts refuse every fetch
  let dlProbe = null;
  const canDownload = () => (dlProbe = dlProbe || fetch('https://cdn.jsdelivr.net/npm/pyodide@0.26.4/package.json', { method: 'HEAD' }).then((r) => r.ok, () => false));
  const loadScript = (src) => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = () => { el.remove(); ok(); }; el.onerror = () => no(new Error('Failed to fetch ' + src)); document.head.appendChild(el); });
  // a voice package (scripts/build-voice.mjs): voice.js + parts/<n>.js carry gzipped files as base64; returns { key → bytes }.
  // Each part is decoded the moment it arrives and its text dropped (holding all the base64 at once crashed artifact frames).
  // base: the package URL (…/tsvg-voice@x/), or a function path → URL (a pack that carries it: tsvg pack --embed-voice)
  async function packedFiles(base, onProgress) {
    const urlOf = (p) => (typeof base === 'function' ? base(p) : base + p);
    if (!root.TSVG_VOICE) await loadScript(urlOf('voice.js'));
    const ix = root.TSVG_VOICE, all = new Uint8Array(ix.total); let at = 0, done = 0;
    const dec = Uint8Array.fromBase64 ? (b) => Uint8Array.fromBase64(b) : (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u; };
    root.TSVG_VOICE_PART = (n, b64) => { const u = dec(b64); all.set(u, at); at += u.length; };
    for (const p of ix.parts) { onProgress(done, ix.total); await loadScript(urlOf('parts/' + p.n + '.js')); done += p.bytes; }
    onProgress(ix.total, ix.total); delete root.TSVG_VOICE_PART;
    const reg = {};
    await Promise.all(ix.entries.map(async (e) => { reg[e.key] = new Uint8Array(await new Response(new Blob([all.subarray(e.at, e.at + e.gz)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }));
    return reg;
  }
  const VOICE_ENGINES = {
    kokoro: { label: 'Kokoro (best, ~90 MB once)', voice: 'af_heart', async load(onProgress) {
      // ponytail: always WASM q8 (~90 MB, the size the button promises); WebGPU wants fp32 (~310 MB) and fails where navigator.gpu has no adapter
      const { KokoroTTS } = await import(KOKORO_ESM), files = {};
      const t = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: (e) => {
        if (e.status !== 'progress' || !e.total || !onProgress) return; files[e.file] = [e.loaded, e.total];
        const v = Object.values(files); onProgress(v.reduce((a, f) => a + f[0], 0), v.reduce((a, f) => a + f[1], 0));
      } });
      return async (text) => { const a = await t.generate(text, { voice: 'af_heart' }); return { samples: a.audio, rate: a.sampling_rate }; }; // ponytail: one generate per line (~510 tokens max)
    } },
    voca: { label: 'tiny-voca (quick, ~32 MB once)', voice: 'M2', async load(onProgress) {
      // @dixitram/tsvg-voice (scripts/build-voice.mjs): tiny-voca + its dizione phonemizer on Pyodide + numpy + onnxruntime,
      // all as scripts, so it runs in claude.ai artifacts too. Pyodide and onnxruntime fetch their files; we answer from memory.
      const emb = Player.embeddedVoice; // the open .tsvg.zip carries the voice (voice/tiny-voca/): nothing to download
      const reg = await packedFiles(emb ? (p) => emb[p] : root.TSVG_VOICE_BASE || VOICE_CDN, onProgress);
      const f0 = root.fetch;
      root.fetch = (u, o) => { const k = String((u && u.url) || u), b = reg[k]; return b ? Promise.resolve(new Response(b, { headers: { 'content-type': /\.wasm$/.test(k) ? 'application/wasm' : 'application/octet-stream' } })) : f0(u, o); };
      let py, session;
      try {
        onProgress(0, 0, 'Starting the voice…');
        if (!root.loadPyodide) await loadScript(PYODIDE + 'pyodide.js');
        py = await root.loadPyodide({ indexURL: PYODIDE }); await py.loadPackage('numpy');
        py.FS.mkdirTree('/dizione-data'); py.FS.mkdirTree('/dizione-src/dizione/data');
        for (const [k, b] of Object.entries(reg)) {
          if (k.startsWith('voca:phonemizer/')) py.FS.writeFile('/dizione-data/' + k.slice(16), b);
          else if (k.startsWith('voca:dizione/')) py.FS.writeFile('/dizione-src/dizione/' + k.slice(13), b);
        }
        py.runPython(`
import json, os, sys
os.environ["DIZIONE_DATA"] = "/dizione-data"
sys.path.insert(0, "/dizione-src")
import dizione
def tsvg_phonemize(text):
    try: r = dizione.phonemize(text)
    except ValueError: return "null"
    return json.dumps({"ids": list(r.ids), "stress": list(r.stress)})
tsvg_phonemize("Warm up.")`);
        const ort = await import(ORT_DIST + 'ort.wasm.min.mjs');
        Object.assign(ort.env.wasm, { wasmPaths: ORT_DIST, numThreads: 1 }); // no threads: artifacts aren't cross-origin isolated
        session = await ort.InferenceSession.create(reg['voca:model.onnx'], { executionProviders: ['wasm'] });
        var T = ort.Tensor;
      } finally { root.fetch = f0; }
      const cfg = JSON.parse(new TextDecoder().decode(reg['voca:config.json'])), voice = Math.max(0, cfg.voices.indexOf('M2'));
      const phon = py.globals.get('tsvg_phonemize'), LIMIT = 500; // the model reads up to 512 tokens per call
      const ints = (a) => new T('int64', BigInt64Array.from(a, BigInt), [1, a.length]), one = (v) => new T('float32', Float32Array.from([v]), [1]);
      const pieces = (text, outp) => { // a sentence that phonemizes too long splits at commas, then in halves
        const p = JSON.parse(phon(text)); if (!p) return; if (p.ids.length <= LIMIT) return void outp.push(p);
        const parts = text.split(/(?<=[,;:])\s+/).length > 1 ? text.split(/(?<=[,;:])\s+/) : [text.slice(0, text.length >> 1), text.slice(text.length >> 1)];
        for (const t of parts) pieces(/[.!?,;:]$/.test(t.trim()) ? t : t + '.', outp);
      };
      const vix = (name) => (name && cfg.voices.indexOf(name) >= 0 ? cfg.voices.indexOf(name) : voice); // tiny-voca voices: cfg.voices (M2 default)
      const run = async (p, v = voice) => (await session.run({ tokens: ints(p.ids), stress: ints(p.stress), voice: new T('int64', BigInt64Array.from([BigInt(v)]), [1]), speed: one(1), pitch_shift: one(0), pitch_range: one(1) }));
      const SP = cfg.vocab['<sp>'], HOP = cfg.hop || 256;
      // one sentence given as caption chunks: voice it whole, cut the audio where each chunk's tokens end (durations: frames per token)
      const joined = async (texts) => {
        const whole = texts.join(' '), full = JSON.parse(phon(/[.!?…]["')\]]?$/.test(whole) ? whole : whole + '.'));
        if (!full || full.ids.length > LIMIT) return Promise.all(texts.map((t) => speak(t)));
        const r = await run(full), audio = r.audio.data, dur = r.durations.data, ends = [];
        let pos = 1; // after <bos>; chunks phonemized alone give the same tokens, plus an <sp> where a chunk ends without a mark
        for (let k = 0; k < texts.length; k++) {
          const p = JSON.parse(phon(texts[k])); if (!p) return Promise.all(texts.map((t) => speak(t)));
          pos += p.ids.length - 2; ends.push(pos);
          if (k < texts.length - 1 && full.ids[pos] === SP) pos++;
        }
        if (pos !== full.ids.length - 1) { const n = full.ids.length - 2; for (let k = 0; k < ends.length; k++) ends[k] = 1 + Math.round(((k + 1) / ends.length) * n); } // ponytail: context changed the phones; split evenly by tokens
        const at = (t) => { let f = 0; for (let k = 0; k < t; k++) f += Number(dur[k]); return Math.min(audio.length, f * HOP); };
        let peak = 0; for (let k = 0; k < audio.length; k++) peak = Math.max(peak, Math.abs(audio[k]));
        const g = peak > 0.99 ? 0.99 / peak : 1;
        return ends.map((e, k) => { const a = audio.slice(k ? at(ends[k - 1]) : 0, k === ends.length - 1 ? audio.length : at(e)); if (g !== 1) for (let q = 0; q < a.length; q++) a[q] *= g; return { samples: a, rate: 24000 }; });
      };
      const speak = async (text, voiceName) => {
        const ps = [], chunks = [], v = vix(voiceName);
        for (const sn of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+(?=["'(\[]?[A-Z0-9])/)) pieces(/[.!?…,;:]["')\]]?$/.test(sn) ? sn : sn + '.', ps); // the model wants a closing mark
        for (const p of ps) chunks.push((await run(p, v)).audio.data);
        const n = chunks.reduce((a, c) => a + c.length, 0), out = new Float32Array(n); let o = 0, peak = 0;
        for (const c of chunks) { out.set(c, o); o += c.length; }
        for (let k = 0; k < n; k++) peak = Math.max(peak, Math.abs(out[k]));
        if (peak > 0.99) for (let k = 0; k < n; k++) out[k] *= 0.99 / peak; // the model can peak a little above 1.0
        return { samples: out, rate: 24000 };
      };
      speak.joined = joined;
      return speak;
    } },
  };
  function wavBlob(samples, rate) {
    const b = new DataView(new ArrayBuffer(44 + samples.length * 2)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); b.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  // clip hashes (same as tsvg bake); crypto.subtle only exists on secure pages, so plain http falls back to sha1Js
  async function sha1(t) {
    const bytes = new TextEncoder().encode(t);
    const h = root.crypto && crypto.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-1', bytes)) : sha1Js(bytes);
    return [...h].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  function sha1Js(m) {
    const n = (((m.length + 8) >> 6) + 1) * 16, w = new Uint32Array(n);
    for (let i = 0; i < m.length; i++) w[i >> 2] |= m[i] << (24 - (i % 4) * 8);
    w[m.length >> 2] |= 0x80 << (24 - (m.length % 4) * 8); w[n - 1] = m.length * 8;
    let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476, e = 0xc3d2e1f0; const x = new Uint32Array(80);
    const rol = (v, s) => (v << s) | (v >>> (32 - s));
    for (let o = 0; o < n; o += 16) {
      for (let i = 0; i < 80; i++) x[i] = i < 16 ? w[o + i] : rol(x[i - 3] ^ x[i - 8] ^ x[i - 14] ^ x[i - 16], 1);
      let A = a, B = b, C = c, D = d, E = e;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? (B & C) | (~B & D) : i < 40 ? B ^ C ^ D : i < 60 ? (B & C) | (B & D) | (C & D) : B ^ C ^ D;
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rol(A, 5) + f + E + k + x[i]) >>> 0; E = D; D = C; C = rol(B, 30) >>> 0; B = A; A = t;
      }
      a = (a + A) >>> 0; b = (b + B) >>> 0; c = (c + C) >>> 0; d = (d + D) >>> 0; e = (e + E) >>> 0;
    }
    const out = new Uint8Array(20); [a, b, c, d, e].forEach((v, i) => { out[i * 4] = v >>> 24; out[i * 4 + 1] = (v >>> 16) & 255; out[i * 4 + 2] = (v >>> 8) & 255; out[i * 4 + 3] = v & 255; });
    return out;
  }
  Player.voiceEngines = VOICE_ENGINES; Player.wavBlob = wavBlob; Player.sha1 = sha1; // tsvg bake --tts en=voca runs the same engine in Chrome
  root.TSVGPlayer = Player;
})(typeof window !== "undefined" ? window : globalThis);
