// Generates examples/why/why.tsvg — "Why TSVG?": the problem TSVG solves, as a tech explainer (tsvg:tech, paper look).
// The isometric props come from the tech-explainer skill's board helpers. Run: node examples/why/why.gen.mjs
import { writeFileSync } from 'node:fs';
import { P, box, face, floor, wallX, G, limb, NEU, WOOD, DARK, GRN, LIME } from '../../skills/tech-explainer/assets/boards/gen/gen.mjs';

const desk = (X, Y, w, d, h = 150) => box(X, Y, h - 12, w, d, 12, WOOD) + box(X + 6, Y + d - 16, 0, 12, 12, h - 12, WOOD) + box(X + w - 18, Y + d - 16, 0, 12, 12, h - 12, WOOD);
const monitor = (X, Y, Z, w, h, screen) => box(X + w / 2 - 20, Y + 10, Z, 40, 30, 8, NEU) + box(X + w / 2 - 6, Y + 16, Z + 8, 12, 8, 60, NEU) + box(X, Y, Z + 40, w, 10, h, NEU) + wallX(X + 8, Y + 10, Z + 40 + h - 8, screen);
const grey = (n, x, y, w, gap = 16, at = '') => `<rect repeat="${n}" as="k" x="${x}" y="=${y} + k*${gap}" w="=${w} - (k % 3)*${Math.round(w / 5)}" h="8" r="4" fill="$shade"${at}/>`;
const T = (x, y, size, text, o = '') => `<text x="${x}" y="${y}" size="${size}" weight="700" font="Outfit"${o.includes('fill=') ? '' : ' fill="$ink"'} text="${text}"${o}/>`;
const M = (x, y, size, text, o = '') => `<text x="${x}" y="${y}" size="${size}" font="JetBrains Mono" fill="$ink" text="${text}"${o}/>`;
const popIn = (at, inner, extra = '') => `<group at="${at}"${extra}><anim prop="opacity" from="0" to="1" dur="0.3"/><anim prop="scale" from="0.85" to="1" dur="0.35" ease="back"/>${inner}</group>`;

// the person from behind, at the left edge (bookends the video)
const personBack = (at) => `<group at="${at}"><anim prop="opacity" from="0" to="1" dur="0.3"/><anim prop="y" from="60" to="0" dur="0.5" ease="out"/>
        ${limb('M300 1160 C 420 1120 520 1080 600 1050', 100, '$deep')}
        <circle x="615" y="1045" r="44" fill="$tile" stroke="$ink" sw="5"/>
        <path d="M0 1500 L10 1100 C 30 980 120 940 220 940 C 330 940 400 1000 410 1120 L 430 1500 Z" fill="$deep" stroke="$ink" sw="6"/>
        <path d="M120 1000 C 150 940 290 940 320 1000 C 280 1050 160 1050 120 1000 Z" fill="$mid" stroke="$ink" sw="5"/>
        <circle x="225" y="830" r="125" fill="#4b3b2e" stroke="$ink" sw="6"/>
      </group>`;

const beats = [];

// 1 · hook: a person at a desk, the agent says "Done"
beats.push(`    <tx:beat id="b1" chapter="The question" plate="1" say="Your AI agent just finished the job. / Now it has to tell you / what it actually did.">
      ${G(560, 930, 1.5, `
        ${desk(0, -40, 520, 300, 170)}
        ${monitor(130, 10, 170, 330, 200, `<rect w="314" h="184" fill="$tile"/>
          <rect x="10" y="10" w="294" h="22" r="4" fill="$shade"/>${T(18, 22, 14, 'Agent')}
          <rect x="14" y="44" w="200" h="34" r="10" fill="$pale" at="=cue('b1.0') + 0.2"/>${T(26, 61, 16, '✓ Done. 14 files changed.', ` at="=cue('b1.0') + 0.2"`)}
          <rect x="100" y="92" w="200" h="34" r="10" fill="$shade" at="=cue('b1.1')"/>${T(112, 109, 16, 'What did you do?', ` at="=cue('b1.1')"`)}
          <rect x="14" y="140" w="120" h="28" r="10" fill="$pale" at="=cue('b1.2')"/><circle repeat="3" as="k" x="=40 + k*22" y="154" r="5" fill="$green" at="=cue('b1.2')"/>`)}
        ${box(150, 160, 170, 220, 80, 8, NEU)}${box(400, 190, 170, 30, 40, 10, NEU)}`)}
      ${personBack('0.1')}
      <tx:tile x="900" y="300" icon="bot" size="120" label="AI agent" at="=cue('b1.0')" hl="=tx:on(cue('b1.0'), cue('b1.1'))"/>
    </tx:beat>`);

// 2 · phase 1: a wall of text
beats.push(`    <tx:beat id="b2" chapter="1 · Text" say="First, agents wrote text. / Pages and pages of markdown. / Too much to read, / and slow to understand.">
      <tx:chip x="250" y="300" text="Step 1 · Text" icon="file-text" at="=cue('b2.0')" hl="=tx:on(cue('b2.0'), cue('b2.1'))"/>
      ${[0, 1, 2].map((k) => `<group at="=cue('b2.1') + ${0.25 * k}"><anim prop="y" from="40" to="0" dur="0.4" ease="out"/><anim prop="opacity" from="0" to="1" dur="0.3"/>
        <rect x="${180 + k * 70}" y="${420 + k * 60}" w="520" h="700" r="14" fill="$tile" stroke="$ink" sw="3"/>
        ${T(210 + k * 70, 465 + k * 60, 30, ['REPORT.md', 'CHANGES.md', 'NOTES.md'][k])}
        ${grey(26, 210 + k * 70, 510 + k * 60, 440, 22)}</group>`).join('\n      ')}
      <tx:pill x="780" y="300" text="too much to read" kind="dark" at="=cue('b2.2')"/>
      <tx:label x="820" y="1180" text="slow" sub="you rebuild the picture yourself" at="=cue('b2.3')" hl="=tx:on(cue('b2.3'), sdur)"/>
    </tx:beat>`);

// 3 · phase 2: html pages and diagrams
beats.push(`    <tx:beat id="b3" chapter="2 · HTML" say="Then came HTML pages, / diagrams you can click, / and neat reference docs. / A big step up, / but an explanation still needs / someone to walk you through it.">
      <tx:chip x="250" y="300" text="Step 2 · HTML" icon="layout-dashboard" at="=cue('b3.0')" hl="=tx:on(cue('b3.0'), cue('b3.1'))"/>
      <tx:window x="110" y="400" w="860" h="620" title="report.html" url="localhost:4330/report" at="=cue('b3.0')">
        <rect x="20" y="20" w="180" h="540" r="10" fill="$shade" at="=cue('b3.2')"/>${grey(14, 36, 50, 140, 34, ` at="=cue('b3.2')"`)}
        <group at="=cue('b3.1')">
          <rect x="260" y="60" w="160" h="80" r="12" fill="$tile" stroke="$ink" sw="2.5"/>${T(290, 100, 24, 'Browser')}
          <rect x="560" y="60" w="160" h="80" r="12" fill="$tile" stroke="$ink" sw="2.5"/>${T(615, 100, 24, 'API')}
          <rect x="410" y="260" w="160" h="80" r="12" fill="$pale" stroke="$ink" sw="2.5"/>${T(430, 300, 24, 'Database')}
          <path d="M420 100 L560 100 M640 140 L520 260 M340 140 L460 260" fill="none" stroke="$ink" sw="3"><anim prop="draw" from="0" to="1" dur="0.8"/></path>
          <circle x="470" y="100" r="10" fill="$green"/>
        </group>
        <rect x="250" y="400" w="560" h="40" r="8" fill="$shade" at="=cue('b3.2')"/>${grey(3, 260, 460, 520, 22, ` at="=cue('b3.2')"`)}
      </tx:window>
      <tx:pill x="320" y="1110" text="✓ great reference" at="=cue('b3.3')"/>
      <tx:pill x="760" y="1110" text="✗ no one explaining" kind="dark" at="=cue('b3.4')"/>
    </tx:beat>`);

// 4 · phase 3: video, 90%
beats.push(`    <tx:beat id="b4" chapter="3 · Video" say="So we moved to video: / a picture that builds / while a voice explains it. / Now, nine out of ten agent reports / are videos.">
      <tx:chip x="250" y="300" text="Step 3 · Video" icon="circle-play" at="=cue('b4.0')" hl="=tx:on(cue('b4.0'), cue('b4.1'))"/>
      <tx:window x="140" y="400" w="800" h="470" title="ORCH-78 · report" at="=cue('b4.0')">
        <rect w="772" h="420" fill="$bg"/>
        <tx:tile x="150" y="170" icon="globe" size="110" at="=cue('b4.1')"/>
        <tx:wire d="M215 170 L340 170" at="=cue('b4.1') + 0.3"/>
        <tx:tile x="400" y="170" icon="server" size="110" at="=cue('b4.1') + 0.5" hl="=tx:on(cue('b4.2'), sdur)"/>
        <tx:wire d="M465 170 L590 170" at="=cue('b4.1') + 0.8"/>
        <tx:tile x="650" y="170" icon="database" size="110" at="=cue('b4.1') + 1"/>
        <rect x="40" y="330" w="692" h="10" r="5" fill="$shade"/><rect x="40" y="330" w="=692*clamp((T - cue('b4.0'))/12, 0, 1)" h="10" r="5" fill="$green"/>
        <text x="386" y="380" size="22" weight="700" font="Outfit" align="center" fill="$green" text="the API asks the cache first" at="=cue('b4.2')"/>
      </tx:window>
      <tx:stat x="540" y="1080" value="90%" sub="of agent reports are videos" size="130" at="=cue('b4.3')"/>
    </tx:beat>`);

// 5 · the mp4 pipeline
beats.push(`    <tx:beat id="b5" chapter="The cost" say="But a normal video is heavy to make. / The agent writes HTML / for every single frame, / a browser takes a screenshot of each one, / and ffmpeg encodes them / into an MP4.">
      <tx:tile x="200" y="430" icon="bot" size="150" label="Agent" sub="writes HTML" at="=cue('b5.1')" hl="=tx:on(cue('b5.1'), cue('b5.3'))"/>
      <tx:code x="350" y="330" w="620" size="20" title="frame-0001.html" at="=cue('b5.1') + 0.3" lines="&lt;div class=&quot;box&quot; style=&quot;left:120px&quot;&gt; | &lt;svg&gt;&lt;path d=&quot;M10 40 …&quot;/&gt; | … × every frame"/>
      <tx:wire d="M200 530 L200 700" at="=cue('b5.3')"/>
      <tx:tile x="200" y="790" icon="panel-top" size="150" label="Headless browser" sub="screenshots" at="=cue('b5.3')" hl="=tx:on(cue('b5.3'), cue('b5.4'))"/>
      <group repeat="10" as="k"><rect x="=360 + k*36" y="=760 - k*8" w="200" h="130" r="8" fill="$tile" stroke="$ink" sw="2" at="=cue('b5.3') + 0.4 + 0.07*k"/></group>
      <tx:wire d="M290 790 C 600 980 700 980 840 1060" at="=cue('b5.4')"/>
      <tx:tile x="880" y="1100" icon="film" size="150" label="ffmpeg → MP4" sub="encode" at="=cue('b5.4') + 0.3" hl="=tx:on(cue('b5.4'), sdur)"/>
    </tx:beat>`);

// 6 · the cost in numbers
beats.push(`    <tx:beat id="b6" chapter="1,800 frames" zoom="1.08" zx="540" zy="760" say="One minute of video / is about eighteen hundred frames. / Every one is drawn, saved and encoded, / and your CPU fan spins up / for minutes.">
      ${G(540, 980, 1.2, [...Array(15)].map((_, k) => box(-140, -140, k * 18, 280, 280, 14, k === 14 ? LIME : NEU)).join(''), ` at="=cue('b6.1')"`)}
      <tx:stat x="540" y="420" value="1,800" sub="frames for one minute" size="130" at="=cue('b6.1')"/>
      <tx:label x="300" y="1110" text="draw · save · encode" sub="× 1,800" mono="1" at="=cue('b6.2')" hl="=tx:on(cue('b6.2'), cue('b6.3'))"/>
      <tx:tile x="850" y="1080" icon="fan" size="120" label="CPU" sub="minutes, not seconds" at="=cue('b6.3')" hl="=tx:on(cue('b6.3'), sdur)"/>
      <group x="850" y="1080" rot="=360*(T - cue('b6.3'))*1.5" at="=cue('b6.3')"><circle r="78" fill="none" stroke="$green" sw="4" dash="18 22"/></group>
    </tx:beat>`);

// 7 · change one word → everything again
beats.push(`    <tx:beat id="b7" chapter="Change = redo" say="And if you change one word, / or switch to dark mode, / every frame is drawn / and encoded again.">
      <tx:window x="140" y="360" w="800" h="300" title="video.mp4" at="0.1">
        <rect w="772" h="250" fill="$bg"/>
        <text x="386" y="110" size="64" weight="800" font="Outfit" align="center" fill="$ink" text="Login is faster" when="=T &lt; cue('b7.0') + 0.6"/>
        <text x="386" y="110" size="64" weight="800" font="Outfit" align="center" fill="$green" text="Sign-in is faster" at="=cue('b7.0') + 0.6"/>
        <rect w="772" h="250" fill="#1d211c" at="=cue('b7.1')"><anim prop="opacity" from="0" to="1" dur="0.3"/></rect>
        <text x="386" y="110" size="64" weight="800" font="Outfit" align="center" fill="#eef1ea" text="Sign-in is faster" at="=cue('b7.1')"/>
      </tx:window>
      <tx:label x="540" y="740" text="one word" sub="or one colour" at="=cue('b7.0')" hl="=tx:on(cue('b7.0'), cue('b7.2'))"/>
      <group repeat="12" as="k"><rect x="=150 + k*62" y="=900 + (k % 2)*20" w="56" h="200" r="6" fill="$tile" stroke="$ink" sw="2" at="=cue('b7.2') + 0.06*k"/><rect x="=150 + k*62" y="=900 + (k % 2)*20" w="56" h="=200*tx:grow(cue('b7.2') + 0.06*k, 0.4)" r="6" fill="$pale" at="=cue('b7.2') + 0.06*k"/></group>
      <tx:pill x="540" y="1220" text="render all 1,800 again" kind="dark" at="=cue('b7.3')"/>
    </tx:beat>`);

// 8 · product tutorials go stale
beats.push(`    <tx:beat id="b8" chapter="Tutorials" say="It's worse for new products. / The app changes every day, / so yesterday's tutorial video / already shows the old screens.">
      <tx:phone x="160" y="420" w="320" h="640" at="=cue('b8.0')">
        <rect w="292" h="612" r="36" fill="$bg"/>
        ${T(30, 90, 30, 'Tasks')}
        <rect x="24" y="130" w="244" h="70" r="14" fill="=T &gt; cue('b8.1') ? $pale : $tile" stroke="$line" sw="2"/>
        <rect x="24" y="220" w="244" h="70" r="14" fill="$tile" stroke="$line" sw="2"/>
        <rect x="24" y="310" w="244" h="70" r="14" fill="$tile" stroke="$line" sw="2"/>
        <rect x="=T &gt; cue('b8.1') ? 24 : 160" y="520" w="=T &gt; cue('b8.1') ? 244 : 110" h="60" r="30" fill="$green"/>
        <text x="=T &gt; cue('b8.1') ? 146 : 215" y="551" size="22" weight="700" font="Outfit" align="center" fill="#ffffff" text="=T &gt; cue('b8.1') ? 'New task' : '+ Add'"/>
      </tx:phone>
      <tx:chip x="320" y="1150" text="=T &gt; cue('b8.1') ? 'v1.8 · today' : 'v1.7 · yesterday'" icon="calendar" at="=cue('b8.1')" hl="=tx:on(cue('b8.1'), cue('b8.2'))"/>
      <tx:window x="560" y="520" w="420" h="300" title="tutorial.mp4" at="=cue('b8.2')">
        <rect w="392" h="250" fill="$bg"/>
        <rect x="140" y="20" w="112" h="220" r="16" fill="$tile" stroke="$line" sw="2"/>
        <rect x="190" y="200" w="52" h="24" r="12" fill="$green"/>
        <circle x="196" y="125" r="44" fill="$ink" opacity="0.75"/><path d="M184 102 L218 125 L184 148 Z" fill="#ffffff"/>
      </tx:window>
      <tx:pill x="770" y="900" text="old screens" kind="dark" at="=cue('b8.3')"/>
      <rect x="560" y="520" w="420" h="300" r="16" fill="none" stroke="$bad" sw="6" at="=cue('b8.3')"/>
    </tx:beat>`);

// 9 · the idea: the video is a text file
beats.push(`    <tx:beat id="b9" chapter="The idea" say="TSVG turns this around. / The video is a small text file: / shapes, words and a voice, / placed on a timeline.">
      <tx:headline text="Don't render the video." text2="Write it." y="330" at="=cue('b9.0')"/>
      <tx:code x="120" y="470" w="840" size="26" title="login.tsvg · 2 KB" at="=cue('b9.1')" mark="=cue('b9.2')"
        lines="&lt;scene dur=&quot;auto&quot;&gt; | &lt;say text=&quot;The API asks the cache first.&quot;/&gt; :: hl | &lt;rect x=&quot;400&quot; w=&quot;160&quot; fill=&quot;$tile&quot;/&gt; :: hl | &lt;text x=&quot;480&quot; text=&quot;API&quot;/&gt; :: hl | &lt;anim prop=&quot;opacity&quot; from=&quot;0&quot; to=&quot;1&quot;/&gt; | &lt;/scene&gt;"/>
      <group at="=cue('b9.3')"><anim prop="opacity" from="0" to="1" dur="0.3"/>
        <line x1="160" y1="1150" x2="920" y2="1150" stroke="$ink" sw="4"/>
        <rect repeat="4" as="k" x="=160 + k*190" y="1125" w="170" h="50" r="10" fill="=k == 1 ? $pale : $tile" stroke="$ink" sw="2"/>
        <circle x="=160 + 760*clamp((T - cue('b9.3'))/2.5, 0, 1)" y="1150" r="14" fill="$green" stroke="$ink" sw="3"/>
        ${T(160, 1220, 26, 'timeline', ' fill="$muted"')}
      </group>
    </tx:beat>`);

// 10 · drawn live, browser + flutter
beats.push(`    <tx:beat id="b10" chapter="Drawn live" say="A player reads that file / and draws every frame live, / right on your screen, / in a browser or a Flutter app. / Nothing is rendered ahead. / Nothing is encoded.">
      <tx:tile x="540" y="330" icon="file-code" size="140" label="login.tsvg" at="0.1" hl="=tx:on(cue('b10.0'), cue('b10.1'))"/>
      <tx:wire d="M540 420 C 540 520 330 520 330 600" at="=cue('b10.1')"/>
      <tx:wire d="M540 420 C 540 520 780 520 780 600" at="=cue('b10.3')"/>
      <tx:window x="60" y="620" w="540" h="380" title="Browser" url="your-app.com" at="=cue('b10.1')" hl="=tx:on(cue('b10.2'), cue('b10.3'))">
        <rect w="512" h="300" fill="$bg"/>
        <tx:tile x="130" y="140" icon="globe" size="90"/><tx:wire d="M180 140 L330 140"/><tx:tile x="380" y="140" icon="server" size="90" hl="1"/>
        ${T(256, 250, 22, 'the API asks the cache first', ' align="center" fill="$green"')}
      </tx:window>
      <tx:phone x="680" y="600" w="230" h="440" at="=cue('b10.3')" hl="=tx:on(cue('b10.3'), cue('b10.4'))">
        <rect w="202" h="412" r="30" fill="$bg"/>
        <tx:tile x="101" y="110" icon="globe" size="70"/><tx:wire d="M101 150 L101 230"/><tx:tile x="101" y="270" icon="server" size="70" hl="1"/>
        ${T(101, 360, 15, 'the API asks the cache first', ' align="center" fill="$green"')}
      </tx:phone>
      <tx:pill x="540" y="1180" text="0 frames rendered · 0 encoded" at="=cue('b10.4')"/>
    </tx:beat>`);

// 11 · one file, many videos
const mini = (x, y, w, h, bg, fg, txt, at, hl) => `<group at="${at}"><anim prop="opacity" from="0" to="1" dur="0.3"/><anim prop="scale" from="0.8" to="1" dur="0.35" ease="back"/>
        <rect x="${x}" y="${y}" w="${w}" h="${h}" r="14" fill="${bg}" stroke="=tx:on(${hl}) &gt; 0.5 ? $green : $ink" sw="=3 + 3*tx:on(${hl})"/>
        <rect x="${x + w * 0.2}" y="${y + h * 0.3}" w="${w * 0.25}" h="${h * 0.22}" r="6" fill="none" stroke="${fg}" sw="2"/><rect x="${x + w * 0.55}" y="${y + h * 0.3}" w="${w * 0.25}" h="${h * 0.22}" r="6" fill="$green" opacity="0.5"/>
        <text x="${x + w / 2}" y="${y + h * 0.75}" size="22" weight="700" font="Outfit" align="center" fill="${fg}" text="${txt}"/></group>`;
beats.push(`    <tx:beat id="b11" chapter="One file, many videos" say="And because the video is made / while it plays, / one file holds many versions: / portrait or landscape, / light or dark, / English or Gujarati. / The timing even follows / each language's voice.">
      <tx:tile x="540" y="720" icon="file-code" size="170" label="one .tsvg" at="0.1" hl="=tx:on(cue('b11.2'), cue('b11.3'))"/>
      <tx:wire d="M455 660 L330 520" at="=cue('b11.3')"/><tx:wire d="M625 660 L760 520" at="=cue('b11.3') + 0.3"/>
      <tx:wire d="M455 800 L330 930" at="=cue('b11.4')"/><tx:wire d="M625 800 L760 930" at="=cue('b11.5')"/>
      ${mini(110, 300, 200, 330, '$tile', '$ink', 'portrait', "=cue('b11.3')", "cue('b11.3'), cue('b11.4')")}
      ${mini(690, 360, 330, 200, '$tile', '$ink', 'landscape', "=cue('b11.3') + 0.3", "cue('b11.3') + 0.3, cue('b11.4')")}
      ${mini(110, 900, 330, 200, '#1d211c', '#eef1ea', 'dark', "=cue('b11.4')", "cue('b11.4'), cue('b11.5')")}
      ${mini(690, 900, 330, 200, '$tile', '$ink', 'ગુજરાતી', "=cue('b11.5')", "cue('b11.5'), sdur")}
      <tx:label x="540" y="1220" text="dur = auto" mono="1" sub="each scene lasts as long as its voice" at="=cue('b11.6')"/>
    </tx:beat>`);

// 12 · sharp + kilobytes
beats.push(`    <tx:beat id="b12" chapter="Small and sharp" say="It's shapes, not pixels, / so it stays sharp at any zoom. / And the whole thing is kilobytes, / where the MP4s are megabytes.">
      <group at="0.1"><anim prop="opacity" from="0" to="1" dur="0.3"/>
        <circle x="300" y="560" r="=110 + 70*tx:grow(cue('b12.1'), 1.2)" fill="$pale" stroke="$ink" sw="=4"/>
        <text x="300" y="575" size="=60 + 40*tx:grow(cue('b12.1'), 1.2)" weight="800" font="Outfit" align="center" fill="$green" text="Aa"/>
      </group>
      <tx:label x="300" y="830" text="vector" sub="sharp at 4×" at="=cue('b12.1')" hl="=tx:on(cue('b12.1'), cue('b12.2'))"/>
      <group at="0.1"><anim prop="opacity" from="0" to="1" dur="0.3"/>
        <rect x="660" y="440" w="240" h="240" fill="$tile" stroke="$ink" sw="3"/>
        <rect repeat="64" as="k" x="=660 + (k % 8)*30" y="=440 + floor(k/8)*30" w="30" h="30" fill="=(abs((k % 8) - 3.5) + abs(floor(k/8) - 3.5)) &lt; 3.2 ? $pale : $tile" opacity="=tx:grow(cue('b12.1'), 1.2)"/>
        <text x="780" y="575" size="100" weight="800" font="Outfit" align="center" fill="$muted" text="Aa" opacity="=1 - 0.6*tx:grow(cue('b12.1'), 1.2)"/>
      </group>
      <tx:label x="780" y="830" text="pixels" sub="blocky when zoomed" at="=cue('b12.1') + 0.6"/>
      <tx:tile x="300" y="1090" icon="file-code" size="130" label="why.tsvg" sub="45 KB of XML" at="=cue('b12.2')" hl="=tx:on(cue('b12.2'), cue('b12.3'))"/>
      <tx:tile x="780" y="1090" icon="film" size="130" label="why.mp4 × 3 layouts" sub="megabytes" at="=cue('b12.3')" hl="=tx:on(cue('b12.3'), sdur)"/>
    </tx:beat>`);

// 13 · libraries → fewer tokens
beats.push(`    <tx:beat id="b13" chapter="Libraries" say="Like a look? / Turn it into a library: / its parts, colours, fonts and music. / The agent imports it in one line / and writes only the story, / so every video costs far fewer tokens.">
      <tx:doc x="90" y="320" w="400" title="tech.tsvgl" quotes="tile · wire · packet | paper · dark themes | fonts · music" from="a library" at="=cue('b13.1')" step="0.5"/>
      <tx:wire d="M500 520 L590 520" at="=cue('b13.3')"/>
      <tx:code x="600" y="420" w="420" size="22" title="my-video.tsvg" at="=cue('b13.3')" mark="=cue('b13.3')"
        lines="&lt;import src=&quot;tsvg:tech&quot;/&gt; :: hl | &lt;tx:tile icon=&quot;server&quot;/&gt; | &lt;tx:wire d=&quot;…&quot;/&gt;"/>
      <text x="300" y="960" size="30" weight="700" font="Outfit" align="center" fill="$muted" text="without a library" at="=cue('b13.5')"/>
      <rect x="120" y="990" w="360" h="40" r="8" fill="$mid" at="=cue('b13.5')"><anim prop="w" from="0" to="360" dur="0.6" ease="out"/></rect>
      <text x="780" y="960" size="30" weight="700" font="Outfit" align="center" fill="$green" text="with one" at="=cue('b13.5') + 0.5"/>
      <rect x="600" y="990" w="40" h="40" r="8" fill="$green" at="=cue('b13.5') + 0.5"><anim prop="w" from="0" to="40" dur="0.4" ease="out"/></rect>
      <tx:stat x="540" y="1170" value="~10×" sub="less to write" size="100" at="=cue('b13.5') + 0.9"/>
    </tx:beat>`);

// 14 · share as .tsvg.zip
beats.push(`    <tx:beat id="b14" chapter="Share" say="To share it, / pack it as a dot tsvg dot zip. / Unzip it, open index dot html, / and it plays almost anywhere. / Or hand the zip / to the web or Flutter player.">
      ${G(300, 640, 1, box(-120, -120, 0, 240, 240, 90, GRN) + floor(-100, -100, 90, `<rect w="200" h="200" r="10" fill="none" stroke="$line" sw="2"/>`), ` at="=cue('b14.1')"`)}
      <tx:label x="300" y="470" text="why.tsvg.zip" mono="1" at="=cue('b14.1')" hl="=tx:on(cue('b14.1'), cue('b14.2'))"/>
      <tx:wire d="M420 640 L560 640" at="=cue('b14.2')"/>
      <tx:window x="580" y="480" w="420" h="330" title="index.html" url="file:///…/why/index.html" at="=cue('b14.2')" hl="=tx:on(cue('b14.2'), cue('b14.4'))">
        <rect w="392" h="250" fill="$bg"/>
        <circle x="196" y="110" r="44" fill="$green"/><path d="M182 88 L216 110 L182 132 Z" fill="#ffffff"/>
        <rect x="30" y="210" w="332" h="10" r="5" fill="$shade"/><rect x="30" y="210" w="=332*clamp((T - cue('b14.3'))/4, 0, 1)" h="10" r="5" fill="$green"/>
      </tx:window>
      <tx:tile x="420" y="1060" icon="globe" size="130" label="TSVGPlayer" sub="web/tsvg-player.js" at="=cue('b14.4')" hl="=tx:on(cue('b14.5'), sdur)"/>
      <tx:tile x="720" y="1060" icon="smartphone" size="130" label="TsvgPlayer" sub="package:tsvg" at="=cue('b14.5')" hl="=tx:on(cue('b14.5'), sdur)"/>
    </tx:beat>`);

// 15 · agents check their own work
beats.push(`    <tx:beat id="b15" chapter="Agent tools" say="And agents can check their own videos. / tsvg check points at the exact line, / and tsvg preview gives them / one picture of every scene / to look at before you do.">
      <tx:code x="90" y="340" w="900" size="22" title="$ tsvg check why.tsvg" at="=cue('b15.0')" mark="=cue('b15.1')"
        lines="why.tsvg:42  &lt;tx:tile icon=&quot;chrome&quot;&gt; :: bad | icon not found — did you mean globe? | why.tsvg:88  text runs off the frame :: bad | ok · 0 errors after the fix :: ok"/>
      <tx:label x="540" y="660" text="line numbers" sub="did you mean…" at="=cue('b15.1')" hl="=tx:on(cue('b15.1'), cue('b15.2'))"/>
      <group at="=cue('b15.2')"><anim prop="opacity" from="0" to="1" dur="0.3"/>
        <rect x="140" y="760" w="800" h="420" r="14" fill="#1d211c" stroke="$ink" sw="3"/>
        <rect repeat="6" as="k" x="=170 + (k % 3)*250" y="=790 + floor(k/3)*190" w="230" h="130" r="6" fill="$bg" at="=cue('b15.3') + 0.12*k"/>
        <rect repeat="6" as="k" x="=200 + (k % 3)*250" y="=830 + floor(k/3)*190" w="=60 + (k*37 % 90)" h="40" r="6" fill="$pale" stroke="$line" sw="1.5" at="=cue('b15.3') + 0.12*k"/>
        <text x="540" y="1150" size="22" font="JetBrains Mono" align="center" fill="#c8cfc2" text="why.preview-landscape.png"/>
      </group>
    </tx:beat>`);

// 16 · recap, back to the desk
beats.push(`    <tx:beat id="b16" chapter="In short" plate="1" pad="1.5" say="So the agent writes the video, / the player draws it, / and you just watch. / Write it. Don't render it.">
      ${G(560, 930, 1.5, `
        ${desk(0, -40, 520, 300, 170)}
        ${monitor(130, 10, 170, 330, 200, `<rect w="314" h="184" fill="$bg"/>
          <circle x="157" y="80" r="30" fill="$green"/><path d="M147 64 L171 80 L147 96 Z" fill="#ffffff"/>
          <rect x="20" y="150" w="274" h="8" r="4" fill="$shade"/><rect x="20" y="150" w="=274*clamp((T - cue('b16.1'))/5, 0, 1)" h="8" r="4" fill="$green"/>`)}
        ${box(150, 160, 170, 220, 80, 8, NEU)}${box(400, 190, 170, 30, 40, 10, NEU)}`)}
      ${personBack('0')}
      <tx:pill x="250" y="490" text="1 · agent writes" at="=cue('b16.0')"/>
      <tx:pill x="540" y="490" text="2 · player draws" at="=cue('b16.1')"/>
      <tx:pill x="830" y="490" text="3 · you watch" at="=cue('b16.2')"/>
      <tx:headline text="Write it." text2="Don't render it." y="300" at="=cue('b16.3')"/>
    </tx:beat>`);

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Why TSVG? The problem it solves, as a tech explainer. Generated by why.gen.mjs (edit that, then run it). -->
<tsvg version="0.10" title="Why TSVG? Video you write, not render">
  <import src="tsvg:tech" as="tx"/>
  <import src="tsvg:icons" as="i"/>
  <options>
    <option id="lang" label="Language" default="en"><choice id="en" label="English" tts="kokoro:af_heart"/></option>
  </options>
  <timeline>
${beats.join('\n\n')}
  </timeline>
</tsvg>
`;
writeFileSync(new URL('./why.tsvg', import.meta.url), xml);
console.log('examples/why/why.tsvg · ' + beats.length + ' beats');
