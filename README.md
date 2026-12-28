# TSVG — video as a document

**TSVG (Timeseries Scalable Vector Graphics) is a video format for videos that are written, not filmed.** A `.tsvg` file is a small XML document: shapes, text, pictures, clips and narration on a timeline. A player draws every frame live, in the browser or in Flutter. Nothing is rendered or encoded, ever.

It was built for AI agents that explain their work as short videos, and for apps that ship tutorials that change every week.

▶ [**Why TSVG** (2½ min, made with TSVG)](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/why/why.tsvg) · [Style gallery](https://panth977.github.io/tsvg/apps/gallery/) · [Playground](https://panth977.github.io/tsvg/apps/playground/) · [Spec](https://panth977.github.io/tsvg/spec/) · [JSR](https://jsr.io/@panth977/tsvg)

## Why

Agents produce a lot of output, and people have to take it in.

1. **Text and Markdown** came first. Too much to read, and slow.
2. **HTML pages, diagrams and interactive explainers** were a big step up. They are great as sandboxes and as reference docs, but an explanation that needs depth (how a flow works, what changed and why) still leaves the reader to put it together.
3. **Video** is where the depth fits: a picture that builds while a voice explains it. Most of our agent output is video now.

The catch was the cost. The usual pipeline (the agent writes HTML for every frame, a headless browser renders it, ffmpeg encodes an MP4, then someone watches) burns minutes of CPU for a video that is mostly boxes, arrows and text. Change one word, or the colours, and every frame renders again. The same problem hits product tutorials: a prototype changes daily, and an MP4 is stale the day after it is cut.

TSVG skips the pipeline. The document **is** the video:

| | MP4 pipeline (HTML → frames → encode) | TSVG |
| --- | --- | --- |
| Make a 1-minute explainer | write HTML, render ~1,800 frames, encode | write ~100 lines of XML, done |
| Change a word or a colour | render and encode again | edit the line |
| Light / dark, portrait / landscape, English / Gujarati | one file per variant | **one file**, chosen while it plays |
| Narration in another language | re-record, re-render | another `<s>` string; timing follows the voice |
| Sharp on a 4K screen or zoomed in | only if rendered at 4K | always: it is vectors |
| Size | megabytes | kilobytes (the demo: 24 variants in one 17 KB document) |
| Agent tokens | every style written out, every time | import a library, write only the content |

## What it looks like

```xml
<tsvg version="0.1" title="@title">
  <layouts><layout id="landscape" w="1920" h="1080"/><layout id="portrait" w="1080" h="1920"/></layouts>
  <options><option id="lang" default="en"><choice id="en"/><choice id="gu" label="ગુજરાતી"/></option></options>
  <themes><theme id="dark" bg="#0e1117" fg="#eef1f7" accent="#7aa2ff"/></themes>
  <strings><s id="title" en="Hello" gu="નમસ્તે"/><s id="vo1" en="Hello, world." gu="નમસ્તે, દુનિયા."/></strings>
  <timeline>
    <scene id="intro" dur="auto" chapter="@title">
      <say at="0.5" text="@vo1"/>
      <text x="=W/2" y="=H/2" size="160" size.portrait="120" weight="800" align="center" text="@title" fill="$accent">
        <anim prop="opacity" from="0" to="1" dur="0.8"/>
      </text>
    </scene>
  </timeline>
</tsvg>
```

With a library the same idea gets shorter. An agent writes only the content and imports the look:

```xml
<tsvg version="0.3" title="Login flow">
  <import src="tsvg:report" as="r"/>
  <timeline>
    <r:title title="How login works" sub="Three hops, one cookie" say="Here is what happens when you sign in."/>
    <r:flow nodes="Browser | API | Auth service" arrows="POST /login | verify" say="The browser posts to the API, which asks the auth service."/>
    <r:code file="api/login.ts" lang="ts" hl="3" code="…" say="This is the line that sets the cookie."/>
    <r:sum text="One request, one cookie, no session table." say="That's the whole flow."/>
  </timeline>
</tsvg>
```

## What you get

- **Decided at play time, not at render time.** Layouts (portrait, landscape, square), themes (light, dark, your brand), languages, audio mixes and any option you define are chosen by the viewer. A scene with `dur="auto"` lasts as long as its narration in the chosen language.
- **Real video controls.** Timeline with chapters, ±10 s, speed, captions, scrub previews, fullscreen, zoom.
- **Libraries.** Package components, themes, fonts and music as a `.tsvgl` library, publish it anywhere (JSR, a URL, a file), import it in one line. Built in: `report`, `tech`, `explainer`, `charts`, `icons` (2,104 Lucide icons), `fx`, `base`.
- **Real media when you need it.** Pictures, screenshots, video clips, fonts, music and baked voice clips ride along in the package.
- **One shareable file.** `.tsvg.zip` is a plain zip with an `index.html` inside: unzip it and it plays in any browser. Or hand the zip to the web or Flutter player.
- **Safe to play.** A plain TSVG document holds no HTML and no JavaScript, so a native engine can play untrusted files.
- **JavaScript when you ask for it.** Optional [web mode](docs/web-mode.md) lets a document use GSAP, Three.js (3D) and sound made in code. It is off unless a page allows it, plays only in the web player, and exports to MP4.
- **Two engines, same frames.** The reference engine in JavaScript (`web/`) and a native Flutter / Dart engine (`flutter/`) draw the same pixels; golden tests keep them in step.
- **Tools for agents.** `tsvg check` reports errors with line numbers and "did you mean", off-frame and overlapping text. `tsvg preview` writes contact sheets an agent can look at. No browser window, no screen recording.

## Quick start

**Make a video with an AI agent (Claude Code).** This repository is a Claude Code plugin:

```
/plugin marketplace add Panth977/tsvg
/plugin install tsvg@tsvg
```
Then ask: *"make a TSVG video explaining our login flow"*. The `tsvg` skill picks a style, writes the document, checks it, bakes the voice and packs a `.tsvg.zip`. Skills: [`tsvg`](skills/tsvg/SKILL.md), [`tech-explainer`](skills/tech-explainer/SKILL.md), [`codebase-explainer`](skills/codebase-explainer/SKILL.md). On claude.ai, upload the `tsvg-video` skill (`npm run build` → `dist/tsvg-video.zip`) and videos play inside artifacts.

**Make one by hand.**

```sh
git clone https://github.com/Panth977/tsvg && cd tsvg
node cli/tsvg.mjs new my-video                 # a starter document (or --style <id>, see `tsvg styles`)
node cli/tsvg.mjs watch my-video/my-video.tsvg # live preview that reloads on every save
node cli/tsvg.mjs make  my-video/my-video.tsvg # check → bake narration → preview sheets → my-video.tsvg.zip
```
No `npm install` needed. Optional parts install themselves on first use into `~/.cache/tsvg`: `playwright-core` for checks and previews (drives your installed Chrome), and a Kokoro voice for narration. `tsvg setup` installs them ahead of time. Details: [docs/tools.md](docs/tools.md).

**Play one in a web page.**

```html
<script src="https://esm.sh/jsr/@panth977/tsvg@0/dist/tsvg.js?raw"></script>
<div id="v" style="width:960px;aspect-ratio:16/9"></div>
<script>new TSVGPlayer(document.getElementById('v')).open('my-video.tsvg.zip');</script>
```
`@0` always serves the newest 0.x release (esm.sh re-checks every 10 minutes), so fixes reach every page without editing it. Pin an exact version (`@panth977/tsvg@0.14.3`) when a page must never change; pages that cannot fetch (claude.ai artifacts) use `https://cdn.jsdelivr.net/npm/@dixitram/tsvg@0/tsvg.js` the same way.

Or `import { TSVGPlayer, TSVG, TSVGZip } from "jsr:@panth977/tsvg"` (Deno, bundlers: `npx jsr add @panth977/tsvg`).

**Play one in Flutter.**

```dart
import 'package:tsvg/tsvg.dart';
final source = await openTsvgAsset('assets/demo.tsvg.zip');
TsvgPlayer(source: source, autoplay: true, options: {'lang': 'gu', 'theme': 'dark'});
```
Add it as a git dependency (`path: flutter`). See [flutter/README.md](flutter/README.md).

## Docs

| | |
| --- | --- |
| [Spec](https://panth977.github.io/tsvg/spec/) ([source](spec/index.html)) | The format: document structure, expressions, nodes, animation, audio, libraries, packages |
| [docs/authoring.md](docs/authoring.md) | Writing TSVG: libraries, layout and timing without numbers, rich text, transitions, clips, effects, beats |
| [docs/web-mode.md](docs/web-mode.md) | Web mode: JavaScript in a document (GSAP, Three.js, sound), and how a page allows it |
| [docs/tools.md](docs/tools.md) | The CLI, live preview, visual editor, captions, packing, voices (Kokoro, tiny-voca, Sarvam) |
| [docs/styles.md](docs/styles.md) | 62 ready-made styles with thumbnails |
| [docs/edit-kit.md](docs/edit-kit.md) | 776 kinds of video from a popular MP4 skill bundle, rated against TSVG (69% native) |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |

## Repository

| Path | What |
| --- | --- |
| [`web/`](web) | Reference engine, no dependencies: `tsvg-core.js` (parser, expressions, renderer, validator), `tsvg-player.js` (player + audio mixer + in-browser voices), `tsvg-zip.js` (packages), `tsvg-web.js` (optional web mode) |
| [`flutter/`](flutter) | Flutter / Dart engine and player widget, with an example app |
| [`cli/`](cli) | The `tsvg` command (`tsvg.mjs`), live server, beat detection, optional-tool installer (`deps.mjs`) |
| [`libs/`](libs) | Built-in libraries (`tsvg:report`, `tsvg:tech`, …) and their shared fonts and sounds |
| [`spec/`](spec) | The specification |
| [`skills/`](skills) | Agent skills shipped with the Claude Code plugin |
| [`templates/`](templates) | What `tsvg new` starts from |
| [`apps/`](apps) | Web pages: `editor` (`tsvg edit` / `tsvg watch`), `playground`, `gallery`, `claude-ai-skill` (source of `dist/tsvg-video.zip`) |
| [`examples/`](examples) | Demo, feature tours, 62 styles, Edit Kit reels |
| [`tests/`](tests) | Unit tests, conformance cases, golden frames |
| [`scripts/`](scripts) | Builds: `dist/` bundle, icons, gallery tables, voice package, `version.mjs` |

```sh
npm install && npm test    # dev only: unit tests + golden frames (needs Chrome)
node scripts/version.mjs 0.14.1 && git commit -am "0.14.1: …" && git tag v0.14.1 && git push --follow-tags   # CI publishes to JSR
```

## Status

The format is a draft (0.x) and may change before 1.0. The web engine, CLI and Flutter engine are in daily use. The spec's "Not in 0.1" section lists what is missing.

## License

MIT. Bundled fonts (Inter, JetBrains Mono, Outfit, Noto Sans Gujarati) are SIL OFL 1.1; `tsvg:icons` is built from [Lucide](https://lucide.dev) (ISC).
