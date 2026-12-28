# Changelog

## 0.15.0 (not released yet)
- **Web mode** (optional): `<tsvg mode="web">` documents may carry one `<script>` and load ES modules with `<modules><module name src/></modules>`. The script sets shape values (`shape('id').x`), draws on the new `<canvas>` element (Three.js and others) and makes sound (`sound(ac)`). TSVG owns the clock: it calls `seek(t)` before every frame, so a frame is the same played, jumped to and exported. Guide: `docs/web-mode.md`; examples: `examples/web/`.
- It is off by default. A page allows it with `new TSVGPlayer(el, { web: true })`; elsewhere (playground, gallery, `tsvg edit`, artifacts, pages already shared) the player says "This video needs web mode" and runs nothing. Plain TSVG is unchanged.
- `tsvg check` reports script errors with their line, unsafe calls (`Math.random()`, timers …), frames that differ when jumped to, empty canvases, and silent or too loud sound. `tsvg export` puts the script's sound in the MP4. New mix bus `script`.
- Flutter: a web mode document shows "This video needs web mode" instead of half a video (`TsvgWebModeError`, `TsvgDoc.web`).
- Faster drawing (web): attribute variants (`size.portrait`) are only looked for on nodes that have some. A frame took 25–59% less time in three example videos; the pictures are identical.
- `tsvg export`: mono sound files (such as narration) were 3 dB (about 30%) quieter in the MP4 than in the player. Now they are the same.

## 0.14.2
- Web player: the settings (gear) icon drew one tooth bent out of shape; it is now a clean, symmetric gear.

## 0.14.1
- Player (web and Flutter): a plain mouse wheel / trackpad scroll over the video no longer zooms it, so a player embedded in a page (or an `<iframe>`) lets the page scroll. Zoom is a trackpad pinch, Ctrl/⌘ + wheel, or a touch pinch; drag still pans while zoomed.

## 0.14.0
- Ready to publish: the repository is reorganised and the README rewritten around the problem TSVG solves (why video, why not MP4, what you get, quick start for agents, web and Flutter).
- Nothing to install up front. `playwright-core` is no longer a dependency: the first command that needs a browser installs it into `~/.cache/tsvg/node`; the first Kokoro `bake` makes its Python venv and downloads the model files into `~/.cache/tsvg`. New `tsvg setup [browser] [voice]` does it ahead of time; `TSVG_NO_INSTALL=1` turns it off, `TSVG_CACHE` moves it. Existing `TSVG_PYTHON` / `TSVG_KOKORO_DIR` setups keep working. Style templates download on first `tsvg new --style` when they are not on disk; the npm package drops from 14.8 MB to 2.4 MB.
- Layout: the web pages live in `apps/` (`apps/editor`, `apps/playground`, `apps/gallery`, `apps/claude-ai-skill` was `web-skill/`). Old GitHub Pages links (`/gallery/`, `/playground/`, `/editor/`) redirect.
- `vendor/edit-kit` (230 MB of third-party skills, kept only as reference) is gone; its TSVG ratings moved to `examples/kit/catalog/`, the tables to `docs/edit-kit.md`.
- Feature guides moved out of the README into `docs/` (`authoring.md`, `tools.md`, `styles.md`, `edit-kit.md`).
- `scripts/version.mjs <x.y.z>` sets the version in every file that carries it.
- `tsvg` with no arguments prints every command (it stopped at `pack`).
- Engine: `renderFrame` returns the texts it drew; code fonts that fail to load fall back to a monospace font. Player: the caption box hides a line the frame already draws (burned-in captions), lighter control scrim.

## 0.13.1
- `tsvg:icons`: 700 of the 2104 Lucide icons drew broken (pieces shifted off the icon: `cog`, `box`, `code`, `usb`, `trending-up`, `chevrons-right`, …). The generator joins each icon's paths into one; a later path that opened with a relative `m` then moved from the previous piece's end point instead of from the origin. `scripts/build-icons.mjs` now makes that first moveto absolute; every icon matches Lucide's own SVG in Chrome (0 of 2104 differ). New golden `icons-grid`.

## 0.13.0
- `tsvg:tech` themes `tm` and `tm-dark`: the TaskManager palette (warm paper, near-black ink, indigo focus; the app's dark mode), next to `paper`, `oizom` and `oizom-dark`.
- `tsvg new` now starts from a report in the codebase-explainer look (`tsvg:tech`, wide stage, theme `tm`, landscape only): how it works (tiles, wires, a packet) → the change (code with lit rows) → the result (a number) → in short (sentence + checked / still open), each picture appearing on the words that name it. The previous `tsvg:report` scene template is `--template report-scenes`.

## 0.12.2
- Faster playback of screenshots with shadows: an opaque picture's shadow is drawn as the shadow of its rectangle (analytic blur) instead of blurring the whole picture every frame. Same pixels; screenshot frames paint 2.5–3× faster when the browser draws the canvas on the CPU.
- Player: the canvas never has more than 1.5 pixels per layout unit (more when zoomed). A 1920×1080 video full-screen on a Retina screen paints 2880 instead of 3456 pixels across (about 30% fewer per frame) with no visible difference.

## 0.12.1
- `r:flow` with 5 boxes: arrow labels move above the boxes instead of being squeezed between them.

## 0.12.0
- Reports that show, not list: `tsvg:report` 1.1 adds `flow` (boxes + arrows with travelling packets, icons, focus), `seq` (sequence diagram: `1>2 :: POST /login`), `arch` (layers of parts with links and focus), `diff` (+/− lines), `files` (git-style changed files), `sum` (ending sentence); `code` is now syntax-highlighted with `lang`, line numbers, `hl="3-5"` focus lines and a `note`.
- `<text syntax="ts|py|go|sql|sh|json|yaml|html|css|diff|…">` (or a file name): code coloured per token, indentation kept; same output on web and Flutter (`TSVG.syntaxMarkup`).
- Static props: `%{p:first}`, `%{p:rest}`, `%{p:lo}`, `%{p:hi}`.
- `tsvg new` template shows a flow and a diff; `tsvg new dir --template explain` for "how does X work" (arch → seq → code → sum).
- The base pill caption takes rich markup.

## 0.11.0
- Packages are now named `.tsvg.zip` (was `.tsvgz`), so every OS opens them as a zip. Same bytes: old `.tsvgz` files still open everywhere, because readers sniff the zip signature, not the name.
- Claude Code plugin + marketplace (`/plugin install tsvg --marketplace Panth977/tsvg`), skills `tsvg`, `tech-explainer`, `codebase-explainer` (PR #1, DixitRam).
- `tsvg:tech` library and the `tech-explainer` / `codebase-explainer` styles (62 styles).
- Engine: a library's functions are callable in expressions (`=tx:on(a, b)`); per-word `fill` on split text (web + Flutter).
- Player: Voice menu and first-play voice picker. Lines without clips can be voiced in the browser with Kokoro or tiny-voca, or read by a browser voice.
- tiny-voca everywhere: `tsvg bake --tts en=voca[:M2]` (and `tts="voca:M2"` on a choice) bakes clips with the player's own in-browser engine, run in Chrome; same hashes as the player.
- Player: *Save video with this voice* (Voice menu) downloads a `.tsvg.zip` with the clips made in the browser; `player.saveWithVoice()` returns the bytes.
- `tsvg pack --embed-voice`: tiny-voca's data inside the package (`voice/tiny-voca/`, ~32 MB); the player uses it instead of downloading.
- Player: clip hashes work on plain-http pages too (SHA-1 fallback when `crypto.subtle` is missing).
- Flutter: lines without a clip are read by the device voice (flutter_tts); `controller.deviceVoice = false` turns it off.
- `dist/` builds the npm package for claude.ai artifacts (`tsvg.js`, `tsvg-libs.js`) and a claude.ai skill zip.

## 0.10.0
- `tsvg watch <file>`: live preview that reloads on every save, keeps the position, shows errors with source lines.
- `tsvg edit <file>` and `editor/`: visual editor. Click to select, drag to move, edit attributes, component props and strings, save.
- Captions files: `TSVG.captions(doc, opts, 'vtt' | 'srt')`, `tsvg captions`, and packages carry `captions/<lang>.vtt`.
- Smaller packages by default. Fonts are subset to the characters the document can show, big JPEG/PNG become WebP, and duplicate files are stored once. Use `--full` to keep files as they are.
- Player: a Chapters menu.

## 0.9.0
- `filter="grayscale(1) sepia(.4) contrast(1.2) brightness(1.1) saturate(1.5) hue(30) invert(1) blur(4) opacity(.8)"` on any node.
- Skew with `skx` / `sky`.
- `tsvg:fx` library. Overlays: grain, vignette, scanlines, leak, flash. Wrappers: grade (named looks), glow, shake, beat.
- Beat grids: with `<music beats="id">`, `tsvg bake` / `make` writes `<data id>`. Use them with `since()`, `idx()` and `pulse()`.
- Ducking: `<mix duck="0.3">` lowers the music under every spoken line, in players and exports.
- In layouts, groups without `w`/`h` size to their children.

## 0.8.0
- The `<video>` node plays clips inside scenes: `start`, `rate`, `loop`, `vol`, `poster`. Clips seek with the timeline and play in sync at the player's speed. The player keeps one element per node, and exports are frame-exact.
- `tsvg pack` adds a poster frame and the clip length to every clip.

## 0.7.0
- `tsvg:charts` library: bars, hbars, line (with area), pie/donut with legend, ring, counter, spark.
- `tsvg:icons` library: 2,104 Lucide icons (ISC). `tsvg icons <word>` finds them by name or tag.
- For library authors:
  - `<dict>` and `%{d[k]}`
  - `%{p:sum}`
  - in `<each>`: `_prev`, `_next`, `_acc`
  - prop defaults may contain commas inside quotes
- `group`/`use` anchors (`ax ay`), `cap`, `nth()`, `commas()`.

## 0.6.0
- Rich text:
  - `rich="1"` markup: `**bold**` `*italic*` `` `code` `` `==highlight==` `[words]($accent)`
  - `ls` letter spacing
  - `split="word|char|line"` with `stagger`
  - `path="M…"` puts text on a curve
- Scene transitions: `<scene in="push 0.6 left">` (fade, slide, push, wipe, zoom, iris, blur), or `<timeline in>` for every scene.

## 0.5.0
- Auto layout with `<row>`, `<col>`, `<grid>`: gap, pad, align, justify, grow, and cards via fill, `r` and shadow.
- Auto timing: `dur="auto"` follows the narration in each language, says chain, `cue()` / `cueEnd()`, and `dur`/`start`/`at` variants. Players use per-option durations and chapters (`TSVG.forOptions`).

## 0.4.0
- Video libraries: `<import src="tsvg:report" as="r">` and components with props (`%{p}`, `<if>`, `<each>`, `<slot>`, language variants).
- Built-in libraries: `base`, `report`, `explainer`.
- Packages are flattened, so every player plays them. `tsvg lib` lists libraries.
- The report template is built on `tsvg:report`.
