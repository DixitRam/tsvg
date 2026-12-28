# Writing TSVG

The [spec](https://panth977.github.io/tsvg/spec/) is the full reference. This page shows the features that matter most when you write a video by hand or with an agent.

## Libraries: write the content, import the look

A library (`.tsvgl`) packages **components with props**, **styles** (themes, fonts, symbols, gradients, music, backdrop) and document defaults. A document imports it and writes only content: same props, same video, every time, in about a tenth of the markup.

```xml
<tsvg version="0.3" title="ORCH-78">
  <import src="tsvg:report" as="r" key="ORCH-78"/>
  <timeline>
    <r:title title="Video libraries are live" sub="Import a style, write only the content" say="Phase one is done."/>
    <r:list title="What changed" items="Import :: one line | Components :: tags with props | Two libraries" say="Three things changed."/>
    <r:shot src="images/screen.png" box="0.08 0.1 0.42 0.4" caption="The import line" say="This is where to look."/>
    <r:stat value="90" suffix="%" label="fewer lines to write" say="Agents write ninety percent less."/>
  </timeline>
</tsvg>
```

| Library | Components | Demo |
| --- | --- | --- |
| `tsvg:report` | `title` `flow` `seq` `arch` `code` (highlighted, `hl` lines) `diff` `files` `shot` `stat` `compare` `sum` `list` (change / check / open / step / no) | [▶ report](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/libs/report.tsvg) |
| `tsvg:explainer` | `title` `point` `chapter` `steps` `stat` `quote` `picture` `versus` `outro` | [▶ explainer](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/libs/explainer.tsvg) |
| `tsvg:tech` | tech explainers in 16:9, 9:16 and 1:1 from one document: `beat` (scene + word-by-word caption; tall or wide stage) `follow` `tile` `label` `pill` `wire` `packet` `box` (isometric) `room` `window` `phone` `doc` `code` `tokens` `chip` `shot` (real UI + ring) `stat` `headline` `sum` `qs`; themes paper (green) · oizom · oizom-dark; skills `tech-explainer`, `codebase-explainer` | [▶ tech explainer](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/styles/tech-explainer.tsvg) · [▶ codebase](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/styles/codebase-explainer.tsvg) |
| `tsvg:fx` | overlays `grain` `vignette` `scanlines` `leak` `flash`; wrappers `grade` (looks) `glow` `shake` `beat` | [▶ effects + beats](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/fx/fx.tsvg) |
| `tsvg:charts` | `bars` `hbars` `line` `pie` (donut) `ring` `counter` `spark`: one tag with a list of numbers | [▶ charts + icons](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/charts/charts.tsvg) |
| `tsvg:icons` | `icon`: 2,104 [Lucide](https://lucide.dev/icons) line icons (ISC), `<i:icon name="rocket" size="64" color="$accent" drawin="0.8"/>`; `tsvg icons rock` finds names | same |
| `tsvg:base` | `num` `heading` `pill` + themes, fonts, music, symbols (`b:tick` `b:dot` `b:cross` `b:arrow`) | used by all |

- Make your own: a `<tsvglib name="…">` file with `<component id props>` bodies (`%{prop}`, `<if>`, `<each>`, `<slot/>`), publish it anywhere (`jsr:@you/pkg@1.0.0/my.tsvgl`, a URL, a relative path). Spec: [§13 Libraries](https://panth977.github.io/tsvg/spec/#libs).
- Override the look from the document: `<themes><theme id="dark" accent="#e4572e"/></themes>` changes one token; your own `<layouts>` or `<option id="lang">` replace the library's.
- Packages are flattened: `main.tsvg` is plain TSVG (any player plays it), `source.tsvg` keeps your imports, library files ride along under `lib/`.

## Layout and timing without numbers

```xml
<scene dur="auto">                                   <!-- as long as its narration, in every language -->
  <say id="a" text="Cards size themselves."/> <say id="b" text="And appear with the voice."/>
  <row x="=W/2" y="=H/2" ax="0.5" ay="0.5" gap="40">  <!-- row / col / grid place their children -->
    <col pad="40" gap="16" fill="$panel" r="24" at="=cue('a')"><text size="30" text="Short"/><text size="56" text="42"/></col>
    <col pad="40" gap="16" fill="$panel" r="24" at="=cue('b')"><text size="28" maxw="360" text="Text wraps and the card grows."/></col>
  </row>
</scene>
```
[▶ layout + timing demo](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/layout/layout.tsvg) · spec [§3.6](https://panth977.github.io/tsvg/spec/#timeline), [§5](https://panth977.github.io/tsvg/spec/#nodes)

## Rich text, word-by-word, transitions

```xml
<timeline in="fade 0.5">                                                  <!-- every scene fades in -->
  <scene dur="auto" in="push 0.6 left">                                   <!-- fade slide push wipe zoom iris blur -->
    <text rich="1" text="Mix **bold**, *italic*, [colour]($accent), ==highlights== and `code`"/>
    <text split="word" stagger="0.12" text="Every word arrives"><anim prop="y" from="60" to="0" dur="0.5"/></text>
    <text ls="14" text="LETTER SPACING"/>
    <text path="M 0 100 C 350 -260 1050 460 1400 60" offset="=0.2*T" text="text on a curve"/>
  </scene>
</timeline>
```
[▶ rich text + transitions demo](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/text/text.tsvg)

## Video clips

```xml
<assets><asset id="clip" src="clips/fractal.mp4"/></assets>
<scene dur="auto">
  <video src="clip" x="=W/2" y="=H/2" ax="0.5" ay="0.5" w="=W" h="=H" fit="cover"/>     <!-- full-bleed footage -->
  <video src="clip" w="640" h="360" r="24" start="2" rate="0.5" rot="-3"/>              <!-- trimmed, slowed, rounded -->
  <text text="Graphics on top" .../>
</scene>
```
Clips seek with the timeline, play at the player's speed, sit in layouts, take masks and transforms, and export frame-exact. `tsvg pack` adds a poster frame. [▶ video demo](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/video/video.tsvg)

## Effects, grades, beats

```xml
<import src="tsvg:fx" as="fx"/>
<music src="beat" loop="1" beats="beats"/>            <!-- tsvg make bakes the beat grid into <data id="beats"> -->
<mix id="full" voice="1" music="0.5" duck="0.3"/>     <!-- music dips under every spoken line -->
<image src="photo" filter="grayscale({1 - clamp(T/3, 0, 1)}) contrast(1.1)"/>   <!-- any node: CSS-style filters -->
<fx:grade look="vintage"><video src="clip"/></fx:grade>   <!-- mono noir warm cool vintage punch faded -->
<fx:beat beats="beats" x="=W/2" y="=H/2"><circle r="160"/></fx:beat>   <circle r="=10 + 24*pulse(t, 'beats', 0.2)"/>
<rect skx="-12"/>  <fx:grain/> <fx:vignette/> <fx:leak/> <fx:scanlines/> <fx:flash at="2"/> <fx:glow>…</fx:glow> <fx:shake at="1">…</fx:shake>
```
[▶ effects + beats demo](https://panth977.github.io/tsvg/apps/playground/?doc=../../examples/fx/fx.tsvg)

## JavaScript, 3D, sound from code

Plain TSVG has none of these. Optional web mode does, in the web player only: [web-mode.md](web-mode.md).
