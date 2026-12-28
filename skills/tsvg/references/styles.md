# TSVG styles: pick one, or make your own

Every video is plain TSVG, whatever it looks like. The look comes from a style: a worked example to start from (`examples/styles/<id>.tsvg`; in the CLI `tsvg new <dir> --style <id>`), or one you design for this video. **Don't force every topic into the tech-explainer look.** Pick the style that fits what is being explained and who will watch it.

## 1. Pick by content

| What you are explaining | Styles that fit |
|---|---|
| How a technology / system works, for anyone | `tech-explainer`, `isometric-explainer`, `architecture-diagram`, `flat-vector-science` |
| How a feature in a codebase works, for its developers | `codebase-explainer`, `code-walkthrough`, `flowchart-decision` |
| A product, app or UI | `product-screenshot-tour`, `screencast-cursor`, `mobile-app-walkthrough`, `feature-onboarding`, `release-notes` |
| Maths, physics, science concepts | `math-animation-dark`, `physics-simulation`, `science-diagram`, `probability-visual`, `chalkboard-lesson` |
| A lesson, how-to or process | `whiteboard-drawing`, `step-by-step-howto`, `sketchnote-doodle`, `mind-map`, `flashcards-bilingual`, `quiz-countdown` |
| Numbers, trends, a report or dataset | `infographic-stats`, `line-chart-reveal`, `bar-chart-race`, `dashboard-kpi-tour`, `pictogram-people`, `market-recap` |
| History, a story, a person, a place | `history-timeline`, `documentary-ken-burns`, `map-route`, `collage-newsroom`, `comic-storyboard` |
| News or a current event | `news-bulletin`, `collage-newsroom`, `weather-report` |
| A comparison or decision | `comparison-versus`, `before-after-slider`, `flowchart-decision` |
| A document, book or long article summarised | `book-summary`, `keynote-slideshow`, `infographic-stats`, `kinetic-typography` |
| Business: pitch, status, results | `pitch-deck-metrics`, `kanban-status-report`, `dashboard-kpi-tour`, `testimonial-cards` |
| A short social clip, promo or announcement | `social-short-vertical`, `listicle-countdown`, `promo-ad-spot`, `event-countdown`, `quote-cards`, `kinetic-typography` |
| A strong mood or era | `retro-synthwave`, `neon-glow`, `glitch-tech`, `swiss-minimal`, `blueprint-technical`, `paper-cutout` |
| Everyday life: food, sport, wellbeing | `recipe-card`, `sports-tactics`, `meditation-breathing` |

Two or three candidates? Read their example documents (the top comment describes the look) and choose the one whose pictures suit the facts you have. Styles mix: a `documentary-ken-burns` story can borrow `infographic-stats` counters for one beat.

## 2. The catalog (62 styles)

### Product & software

- `product-screenshot-tour` — Real screenshots in a browser frame: camera zooms into regions, a spotlight dims the rest, highlight boxes and callout pills with arrows.
- `screencast-cursor` — Screen-recording look: a vector cursor glides and clicks with ripples, typed input, a dropdown, drag and drop, REC badge and step captions.
- `feature-onboarding` — Onboarding pages: big friendly illustrations, a title and one line, stretching page dots, Skip/Next and swipe transitions.
- `release-notes` — What's new in v0.2: a version badge, a changelog with NEW/IMPROVED/FIXED chips, a live demo per entry and a before/after wipe.
- `qa-bug-walkthrough` — A bug report as a video: ticket header, environment chips, repro steps beside a phone, expected vs actual, root cause and verdict stamps.
- `mobile-app-walkthrough` — A vector phone holds a real screenshot and vector screens: taps with ripples, slides, a bottom sheet and a turn to landscape.
- `dashboard-kpi-tour` — Analytics dashboard: KPI cards count up, sparklines and a 30-day line draw, bars grow, and a spotlight focuses one panel at a time.
- `code-walkthrough` — An editor in JetBrains Mono with token colours, a moving line highlight, annotations beside lines and a unified diff that pushes lines down.
- `codebase-explainer` — How a feature really works, for the dev team: real logos, one blue focus at a time, a packet riding the flow, the code that proves it, the rows it writes, and an honest In short + checked / open ending. Oizom paper or editor-dark; tsvg:tech.
- `terminal-cli-demo` — Terminal recording: typed commands with a block cursor, output lines, progress bars and a success tick; modern or retro green CRT theme.
- `architecture-diagram` — Blueprint system diagram: services pop in, arrows draw on, packets flow along curves, and the camera zooms into one service to open it up.
### Education & science

- `math-animation-dark` — Axes draw on, a sine curve traces, a tangent slides and the slope becomes cosine; coloured equation terms and path morphs.
- `whiteboard-drawing` — Marker doodles draw stroke by stroke with handwritten notes: how habits stick, from cue to routine to reward.
- `chalkboard-lesson` — Green board, dusty chalk handwriting, pie diagrams, underlines and a circled answer: adding fractions step by step.
- `science-diagram` — The water cycle built up part by part: numbered callouts with leader lines, flow arrows, rain and rivers in motion.
- `physics-simulation` — Live motion from equations: a projectile with trace and vectors, a launch-angle sweep, pendulums with energy bars.
- `probability-visual` — Coin grid with a live heads counter, dice combinations and histograms that grow from flat into a bell curve.
- `quiz-countdown` — Game-show quiz: question card, four answers, a countdown ring, a pop reveal with confetti and a running score.
- `flashcards-bilingual` — English → Gujarati flashcards that flip to word, pronunciation and an example sentence; English or Gujarati captions.
- `step-by-step-howto` — Six numbered steps on a progress rail: terminal and browser illustrations, checklist ticks, light and dark themes.
- `mind-map` — A trip plan as a mind map: coloured branches grow from a central topic while the camera travels branch to branch.
### News & data

- `collage-newsroom` — Paper-texture collage: cut-out photos with tape, torn clippings, a highlighter over wire copy, red marker circles and a map pin.
- `bar-chart-race` — Ten countries' solar output 2015–2024: ranked bars slide past each other, driven by data() and a soft-rank <fn>, with a year counter.
- `line-chart-reveal` — Global temperature 1880–2024: the line draws through a growing clip, a shaded area follows, annotations pop in, warming stripes close.
- `infographic-stats` — Food waste in numbers: big counters, plate and bin icon arrays, a donut chart and three labelled habit cards on flat colour blocks.
- `map-route` — A 1497 sea voyage on an antique map: the camera pans and zooms leg by leg as a dotted route and ship marker advance, with distance cards.
- `history-timeline` — Two centuries of electricity: the camera pans along a dated line, photo and animated-icon cards rise in, a year counter follows.
- `documentary-ken-burns` — The vanishing night sky: slow pans and zooms on photos, cross-fades, letterbox, film grain, serif lower thirds and a drone bed.
- `news-bulletin` — Breaking-news sting, headline bar, LIVE badge, on-air clock, lower thirds, data graphic and a scrolling ticker on a fictional heat story.
- `weather-report` — Weekend forecast: a stylised region map with temperature bubbles, animated sun/cloud/rain/storm icons, a radar band, wind and a 5-day strip.
- `market-recap` — Closing bell for fictional indices: green/red tiles with sparklines, data-driven candlesticks, gainers, losers, sector heatmap and ticker.
### Design aesthetics

- `flat-vector-science` — Bright flat-vector space scene with cute round characters explains why Earth has seasons: tilt, not distance.
- `isometric-explainer` — Isometric blocks assemble a tiny cloud city and follow one photo backup from phone to edge servers.
- `paper-cutout` — Layered paper cut-outs with drop shadows and 8 fps jitter walk through making masala chai for two.
- `retro-synthwave` — Neon perspective grid, striped sunset sun, chrome type and VHS scanlines explain a synth: oscillator, filter, envelope.
- `swiss-minimal` — Strict 12-column grid, huge bold sans and one red accent show why transit maps trade distance for clarity.
- `neon-glow` — Flickering neon tubes on a brick wall explain how a neon sign glows: glass, gas, voltage and colour.
- `blueprint-technical` — White line drawings, dimension lines and callouts on a blueprint grid work out bicycle gear ratios.
- `glitch-tech` — RGB-split, band-sliced type, data rain and scanlines explain why passwords leak and how passkeys fix it.
- `sketchnote-doodle` — Hand-drawn wobbly boxes, arrows, sticky notes and highlighter on dotted paper: how to run a good team retro.
- `kinetic-typography` — Big condensed words fly in as they are spoken, with colour flips per line: packing for a week in one bag.
### Marketing & social

- `social-short-vertical` — Portrait-first reel: a one-second hook, word-by-word highlighted captions, quick colour cuts, vector stickers and a top progress bar.
- `tech-explainer` — Cream paper, outlined logo tiles, boxed labels, pale-green isometric props and a caption that turns green word by word; one document plays in 16:9, 9:16 and 1:1. Built on tsvg:tech.
- `podcast-audiogram` — Square cover art, a live waveform driven by noise, two speakers and a pull quote that lights up word by word.
- `lyric-karaoke` — A spoken poem with a gold sweep across the current line, the next line previewed, over a night sea with a sweeping lighthouse beam.
- `quote-cards` — Elegant serif quotes on slowly zooming photos with a frosted-glass card, author line and fade-through-black card transitions.
- `listicle-countdown` — Big numbers counting 5 to 1, an illustrated item per entry with a stat bar, and a #1 reveal with rays and confetti.
- `promo-ad-spot` — Punchy product spot: vector logo burst, feature punches cut on a 120 BPM beat, animated gauges and a pulsing price/CTA end card.
- `event-countdown` — Save-the-date event promo: gradient title, calendar and venue cards, a live flip-clock countdown, speaker avatars, agenda and register CTA.
- `testimonial-cards` — Review cards slide in with initials avatars, star ratings that fill, typed quotes, then a rating summary bar chart and CTA.
- `pitch-deck-metrics` — Slide-style startup pitch: problem, solution, TAM/SAM/SOM, a traction chart that draws itself, team, and a use-of-funds donut.
- `keynote-slideshow` — Conference-talk slides: big gradient titles, numbered bullet build-ins, Ken Burns photo slides, a bar chart and push/fade transitions.
### Practical & everyday

- `recipe-card` — Overhead kitchen recipe: thali photo, ingredient checklist ticking off, step cards with countdown-ring timers. Gujarati dal.
- `comparison-versus` — Split-screen A vs B: electric vs petrol scooter over five rounds, bars per side, a winner badge per row, running score.
- `before-after-slider` — A vertical slider sweeps a clip between two states: cluttered vs clean settings page, results card, hazy vs edited photo.
- `flowchart-decision` — Blueprint decision tree: diamonds and yes/no branches draw on, a token walks a real bug through it, the outcome lights up.
- `kanban-status-report` — Sprint status on a kanban board: cards slide between columns, burndown with projection, risks callout, one ask.
- `sports-tactics` — Football tactics: vector pitch, player dots on keyed paths, run and pass arrows drawing on, highlighted zones, camera zoom.
- `meditation-breathing` — Calm 4-4-6 breathing guide: soft gradient, a circle that grows and shrinks with the breath, phase arc and counts.
- `book-summary` — The Art of War in a minute: vector cover opens, pages turn, one idea per spread with a drawn icon and quote, takeaways.
- `pictogram-people` — Herd immunity with 100 icon people: infection spreading, 70 immune, outbreak fizzling, people regrouping, threshold chart.
- `comic-storyboard` — Six-panel comic revealed panel by panel with a moving camera: speech bubbles, captions, halftone dots, POP! lettering.

## 3. Your own style (nothing fits, or the user names a look)

When the user asks for a look none of these has ("like a Kurzgesagt video", "Apple keynote", "90s VHS", "Ghibli-like watercolour", "our brand"), or the topic clearly wants something else, design the style for this video:

1. **Research it.** Search the web for the look (examples, stills, design write-ups) and note what makes it recognisable: palette (4–6 colours), typography (weight, case, size contrast), shapes and line (flat, outlined, textured, isometric, hand-drawn), composition (centred, grid, full-bleed, split), motion (snappy or calm, how things enter, camera moves), captions and text treatment.
2. **Make it original.** Take the qualities, never the property: no copied characters, mascots, logos, brand marks, trademarked names or art. "In the spirit of" a look, not a recreation of a channel or show.
3. **Write a style card** as a comment at the top of the document before any scene: palette as `<theme>` tokens, fonts (only the bundled ones: Inter, Outfit, JetBrains Mono, Noto Sans Gujarati, or the user's), layout grid and safe areas per layout, the motion vocabulary (3–5 moves), the caption treatment, and 3 "never" rules. Every scene follows the card.
4. **Start from the closest catalog style** for structure (layouts, timing, how narration cues visuals), then restyle it to the card. Put repeated parts (a card, a label, a character) in `<defs><component>` so the look stays consistent.
5. **Check it like any other video:** one idea per scene, visuals cued to the words that name them, readable text in every layout.

Tell the user in one line which style you used and why ("a documentary style: this is a history story"), so they can ask for another.
