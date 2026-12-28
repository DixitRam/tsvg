# Tools

The `tsvg` command line (`node cli/tsvg.mjs`, or `tsvg` once installed). `tsvg` with no arguments lists every command.

## Optional parts install themselves

A fresh install has no dependencies. The first command that needs a browser (`check`, `preview`, `make`, `render`, `export`, `test`) installs `playwright-core` into `~/.cache/tsvg/node` (once, ~10 MB); it drives your installed Chrome (`TSVG_CHROME=/path/to/chromium` for another one). The first `bake` with Kokoro makes a Python venv with `kokoro-onnx`, `soundfile` and `fonttools` in `~/.cache/tsvg/py` and downloads the model files (~340 MB) into `~/.cache/tsvg/kokoro`.

```sh
tsvg setup            # both, ahead of time
tsvg setup browser    # just playwright-core
TSVG_NO_INSTALL=1     # never install; commands say what is missing
TSVG_CACHE=/elsewhere # move the cache
```
`export` (MP4) also needs `ffmpeg` on the PATH.

An npm install carries only the style catalogue: `tsvg new dir --style <id>` downloads that style and its fonts and pictures from GitHub (this release's tag) into `~/.cache/tsvg/styles/` the first time. A git checkout has them all in `examples/styles/`.

## Live preview, visual editor, captions, small packages

```sh
tsvg watch my.tsvg       # live preview: reloads on every save, keeps the position, shows errors with line numbers
tsvg edit  my.tsvg       # visual editor: click to select, drag to move, edit attributes / component props / strings, save
tsvg captions my.tsvg --lang gu -o gu.vtt      # WebVTT (or --srt) of the narration
tsvg pack  my.tsvg       # packages carry captions/<lang>.vtt; fonts are subset, big pictures become WebP (--full: as is)
```
The editor also opens read-only on the web: [▶ editor with the report demo](https://panth977.github.io/tsvg/apps/editor/?doc=../../examples/libs/report.tsvg). The player has a Chapters menu. Full list: [CHANGELOG](../CHANGELOG.md).

## Voices

`tsvg bake` records every `<say>` line in every language and writes a `<voices>` table (with content hashes, so only changed lines are re-recorded):

- `kokoro:<voice>` (default for English): local, open source ([kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)). Set up on first use (above); `TSVG_PYTHON` / `TSVG_KOKORO_DIR` point at your own instead.
- `sarvam:<speaker>` or `sarvam:<model>@<speaker>`: [Sarvam AI](https://www.sarvam.ai) for Indian languages. Needs `SARVAM_API_KEY`.

- `voca:<voice>` (default `M2`): [tiny-voca](https://huggingface.co/n4ze3m/tiny-voca), the player's own in-browser voice, run in Chrome by the CLI. Nothing to install besides Chrome and `ffmpeg`; its files (~32 MB) download once into `~/.cache/tsvg/cdn/`. A clip baked here has the same hash as one a viewer makes in the player.

Choose per language with `tts="…"` on the `<choice>` or `--tts gu=sarvam:shubh` / `--tts en=voca`.

Without baked clips, viewers still get a voice:

- **Web player**: the Voice menu (mic button) makes clips in the browser with tiny-voca or Kokoro, or reads lines with a browser voice. *Save video with this voice* then downloads a `.tsvg.zip` that carries those clips (WAV), so the next viewer needs nothing.
- **`tsvg pack x.tsvg --embed-voice`**: tiny-voca's data (~32 MB) rides inside the package (`voice/tiny-voca/`), so the player voices it without downloading the model; only the small Pyodide / onnxruntime loaders still come from jsdelivr. Big: over TaskManager's 25 MB upload limit.
- **Flutter**: lines without a clip are read by the device's voice (flutter_tts); `controller.deviceVoice = false` for captions only.
