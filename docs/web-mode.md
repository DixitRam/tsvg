# Web mode: JavaScript in a TSVG

Plain TSVG has no JavaScript. That is what makes it safe to play and lets it run in Flutter. **Web mode** is an optional extra for videos that need more: the document carries one script, which can load libraries such as GSAP (movement) and Three.js (3D), draw on a canvas and make its own sound.

Use it only when plain TSVG cannot do the job. A web mode video:

- plays only in the **web player**, and only on a page that allows it (below). Flutter, the playground, `tsvg edit` and claude.ai artifacts show "This video needs web mode" instead;
- needs **internet** when its libraries come from a CDN;
- still exports to MP4 (`tsvg export`), with its pictures and its sound.

## Allow it on your page

It is off by default. Allow it only for documents you trust: the script can do anything your page can do.

```js
new TSVGPlayer(el, { web: true }).open('my-video.tsvg');
```

The `tsvg` commands (`watch`, `check`, `render`, `preview`, `export`) run scripts too, so use them on web mode files you trust. `tsvg pack --html` makes a page that already allows its own video.

## A first video

```xml
<tsvg version="0.15" mode="web">
  <modules>
    <module name="gsap" src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/+esm"/>
  </modules>
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <timeline>
    <scene id="intro" dur="3">
      <rect id="box" x="200" y="460" w="160" h="160" r="24" fill="#f5a623"/>
    </scene>
  </timeline>
  <script><![CDATA[
    const { gsap } = modules.gsap;
    const tl = gsap.timeline({ paused: true });
    tl.to(shape('box'), { x: 1500, rot: 360, duration: 2, ease: 'elastic.out(1, 0.4)' }, scene('intro').start);
    return { seek(t) { tl.seek(t); } };
  ]]></script>
</tsvg>
```

- `mode="web"` turns it on for this document.
- `<module name src>` loads an ES module before the first frame. Always write an **exact version**: "latest" would change old videos.
- One `<script>`, inside `<![CDATA[ … ]]>`. It runs once, sets everything up and returns an object.

## The one rule: TSVG owns the clock

Before every frame TSVG calls `seek(t)`: "this is the time, show it". The same `t` must always give the same picture, because viewers jump around and the MP4 export draws frames one by one. So:

- set everything from `t`; do not add a little each time (`x += 5`);
- keep library timelines **paused** and move them with `seek`;
- no `Math.random()`, `Date.now()`, timers or `requestAnimationFrame`. Use `random()` and `t`.

`tsvg check` warns about these, and compares frames played and jumped to.

## What the script gets

| Name | What |
| --- | --- |
| `modules.gsap` | A loaded `<module>`, by its name |
| `shape('id')` | The values of the shape with that id: `x y rot scale opacity fill w h text …`. Read, set or animate them; `null` gives a value back to the document |
| `shape('id').canvas` | For `<canvas>`: a real canvas to draw on |
| `scene('id')` | `{ id, start, dur, end }` in seconds |
| `file('id')` | The address of an `<asset>`, for loaders |
| `W` `H` `layout` | Size and id of the current layout |
| `options` `theme` | What the viewer chose (`options.lang`) and the theme's colours (`theme.accent`) |
| `duration` | Length of the video |
| `random()` | The same numbers on every run. `random(n)`: always the same number for the same `n`, safe inside `seek` |

The script runs again when the layout or an option changes, because sizes, colours and scene lengths can change with them.

## What it returns

| Name | What |
| --- | --- |
| `seek(t)` | Show the time `t` (seconds). Needed, unless there is only `sound` |
| `sound(ac)` | Optional: make the sound for the whole video |
| `dispose()` | Optional: clean up before the script runs again |

## 3D and other drawing: `<canvas>`

```xml
<module name="three" src="https://cdn.jsdelivr.net/npm/three@0.188.0/+esm"/>
…
<asset id="planet" src="images/planet.jpg"/>
…
<canvas id="stage" w="=W" h="=H"/>
```
```js
const THREE = modules.three;
const renderer = new THREE.WebGLRenderer({ canvas: shape('stage').canvas, alpha: true, antialias: true });
renderer.setSize(W, H, false);
const texture = await new THREE.TextureLoader().loadAsync(file('planet'));   // no frame is drawn before this is ready
// … scene, camera, planet …
return { seek(t) { planet.rotation.y = t * 0.5; renderer.render(world, camera); } };
```

TSVG places the canvas like an image, with other shapes under and over it. It has one pixel per layout unit. Draw in `seek(t)`, every time. Models work the same way with a loader, for example `…/three@0.188.0/examples/jsm/loaders/GLTFLoader.js/+esm`.

## Sound

`ac` is an `OfflineAudioContext` as long as the video, so its time **is** video time. Connect everything to `ac.destination` and start each sound at the second it belongs to:

```js
sound(ac) {
  const o = new OscillatorNode(ac, { frequency: 440 }), g = new GainNode(ac, { gain: 0.4 });
  g.gain.setValueAtTime(0.4, 1.5); g.gain.exponentialRampToValueAtTime(0.001, 2.2);
  o.connect(g).connect(ac.destination); o.start(1.5); o.stop(2.2);
}
```

TSVG makes the sound once and plays it like any other clip: pause, jump, speed, volume and mute just work, and the MP4 gets the same sound. `<mix id="quiet" script="0.5"/>` sets its volume. Use this `ac`, not `new AudioContext()`. To play a file, `<sfx>` and `<music>` are simpler.

Making it takes time: about 18 seconds for a full 5-minute test on a slow server. The picture shows at once; play waits for the sound. After an option or layout change the script's sound is made again, and is silent until it is ready.

## Limits

- Only canvas drawing and shape values. HTML and CSS elements are not part of the video.
- `split` text: the script can move the whole text, not its pieces. For single letters use one `<text>` each.
- A script cannot change `id at dur when only repeat as clip mask blend src ref split rich syntax align fit`.
- Pictures from another site must allow it (CORS), or the video cannot be exported. Files next to the document always work.
- The libraries are not put inside a package yet, so playing needs internet. A script with no `<module>` from the web works offline.
- Tested in Chrome.
- **GSAP's licence** is free, also for commercial videos, but not for tools that let people build animations without code and compete with Webflow ([licence](https://gsap.com/community/standard-license/)). Use it from written code only.

## Examples

Try one with `tsvg watch examples/web/<name>.tsvg` (the online playground does not run scripts).

| File | Shows |
| --- | --- |
| [`examples/web/gsap.tsvg`](../examples/web/gsap.tsvg) | Shapes and text moved by GSAP |
| [`examples/web/three.tsvg`](../examples/web/three.tsvg) | 3D with Three.js, a picture on a planet, text that follows 3D |
| [`examples/web/sound.tsvg`](../examples/web/sound.tsvg) | Music and effects made in JavaScript, no libraries |
