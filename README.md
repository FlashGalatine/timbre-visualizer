# Timbre

A **Streamer.bot-native microphone audio visualizer** for OBS — 52 hand-built canvas/WebGL
effects in one overlay, driven live from a browser control panel (usable as an OBS dock).
**No dedicated server**: the overlay captures its own microphone with the Web Audio API,
and Streamer.bot's built-in HTTP + WebSocket servers do the hosting and config relay.

![Timbre overlay](docs/img/overlay.png)

## How it works

```
control.html ── DoAction "Timbre Push" {config} ──► Streamer.bot (C# caches + broadcasts)
                                                        │ General.Custom
                                                        ▼
                                    overlay page (OBS Browser Source)
                                    ├─ getUserMedia + AnalyserNode  ← its OWN mic capture
                                    └─ 52 self-registering effect factories
```

- **No audio crosses any wire.** Each overlay page runs its own `getUserMedia` →
  `AnalyserNode` (fftSize 2048, folded into 32 bands from 60 Hz to 12 kHz, ~30 fps; beside
  them the 32 values 750 Hz apart that effects built earlier were tuned on). Only the
  settings JSON travels, via Streamer.bot.
- **One config message** (`timbre:config`) carries everything: active effect, global knobs,
  scene placement, the afterglow length, per-effect knobs, the mic device to capture, and
  whether the browser processes it. **Microphone processing** on (the default) is the browser's
  echo cancellation, noise suppression and automatic gain; off is the raw microphone, which
  is truer to the sound but lets room noise through in quiet moments.
- After checking Streamer.bot's identity and subscription, each page asks
  `Timbre Push` to replay the saved config. If profiles share a port, set
  [`sbinstance`](docs/SETUP.md#choosing-the-right-bot) on every dock and source.
- All names/defaults/ranges live in one file (`shared/viz-config.js`) used by the overlay,
  the control panel, and the verify suites.

## Quick start (no Streamer.bot needed)

First, get the code — either `git clone https://github.com/FlashGalatine/timbre-visualizer.git`
or click **<> Code → Download ZIP** on the repo page and extract it. You need Node.js 20
or later. Inside the folder, run `npm install` (or `npm ci` for a clean install from
the lockfile).

The mock uses Streamer.bot's default ports. If both are free and no live pages use
them, run `npm start` and open `http://127.0.0.1:7474/`. Otherwise choose two unused
ports for the mock. For example, in a new PowerShell window, run

```powershell
$env:SB_HTTP_PORT = '17418'
$env:SB_WS_PORT = '18418'
npm start
```

In this example, open `http://127.0.0.1:17418/`. Launch the dock and an overlay from
the index so both use the selected WebSocket port. Grant microphone access in your
browser. Pick Waveform in the dock and speak to see the line move. When finished,
close the pages, stop the mock with Ctrl+C and close that PowerShell window.

## Quick start (real Streamer.bot)

> [Review the known issues and off-air checks](docs/REMEDIATION-PLAN.md) before switching
> between bots. A source address can pin the look, but the connected bot still supplies
> the microphone settings. [Compare each installation](docs/INSTALLATION-CHECK.md)
> to check the embedded `Timbre Push` separately from the served pages.
>
> When upgrading from **v1.0.500 or earlier**, set the target name on shared
> ports before reopening any pages. [Update the three page folders together](docs/SETUP.md#updating),
> refresh the pages and re-paste the matching C# in each bot.

Follow **[docs/SETUP.md](docs/SETUP.md)**. The example URLs below assume one bot on
the default ports. If two bots share a port, add [`sbinstance`](docs/SETUP.md#choosing-the-right-bot)
to every dock and source, including sources that follow the dock.

Map four HTTP-server folders
(`timbre-overlay`, `timbre-shared`, `timbre-control`, `timbre-spike`), create one action
named exactly **`Timbre Push`** with the C# in [actions/timbre-push.cs](actions/timbre-push.cs),
put that action in a blocking action queue (the setup guide says why),
then add `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-300x220.html` (or the
4:3 `mic-visualizers-1440x1080.html` / 16:9 `mic-visualizers-1920x1080.html` pages, which
scale to whatever size you give the Browser Source — 720×540, 1280×720, 960×540 …) as an
OBS Browser Source and
`.../timbre-control/control.html` as a Custom Browser Dock.

> **First: run the mic spike.** OBS's embedded browser has no permission prompt; add
> `.../timbre-spike/mic-test.html` as a Browser Source once to confirm it auto-grants
> the microphone on your OBS build (see docs/SETUP.md → "CEF mic check").

## The 52 effects

22 canvas-2D + 30 WebGL (three.js, vendored — works offline). Includes spectrum bars,
waveforms, matrix rain with custom text, seasonal/holiday scenes, Pride flags, and
floating 3D scenes that answer the voice (a rose that blooms, birds on a wire, a school
of fish, a Christmas tree whose lights carry your voice, three jack-o'-lanterns whose candles
burn with it, a cherry tree in blossom that your voice blows the petals off, a sunset sea whose
swell answers your voice and which a thump turns into a great wave, a fairy ring of toadstools
that rise and glow with your voice and duck into the leaves at a thump, fireworks over a lake at night
that your voice sets off from eight sites along the shore and a thump turns into a finale, a Lunar New Year street whose
lanterns your voice lights while a paper dragon chases its pearl through them, and a thump sets off the firecrackers; and a heart made of paper hearts that your voice turns to gold column by column round a beating ruby, until a thump looses Cupid's arrow through it; and a rainbow of your voice standing in a shower over a dry-stone wall, until a thump brings the sun out and the rainbow's end comes down into a pot of gold; and a goose egg whose wax-resist pattern your voice writes as it turns, until a thump dyes it dark and melts the wax away to show every line in colour; and a sugar skull whose royal icing your voice pipes anew, warm or cool with your pitch, until a knock brings a monarch butterfly to visit). A Browser Source can also carry its own visualizer and look in its address, so one OBS scene can hold several different ones. The dock's **Copy source address** button makes the address (see docs/SETUP.md → "Several visualizers in one scene"). Add your own: drop a factory file in `overlay/factories/`, register it in
`shared/viz-config.js`, add a `<script>` tag to the three overlay pages — see [docs/EFFECTS.md](docs/EFFECTS.md).

## Verification

See [the clean setup and effect checklist](docs/ACCEPTANCE.md) for the off-air results
and [OBS capacity measurements](docs/OBS-CAPACITY.md) for the limits of that test setup.

```
npm run verify           # under Node, no browser: the settings tables, config handling, the effects' arithmetic, the transport and the dock's logic, against a mock of Streamer.bot
npm run verify:render    # in the Edge or Chrome on the machine, with a fake microphone: what the pages draw, and the dock operated by mouse and keyboard
npm run verify:cs        # Windows only: compiles the C# action and runs its accept/reject cases
```

`npm install` brings `playwright-core`, which `verify:render` drives. It uses the Edge or Chrome
already on the machine and downloads no browser. `verify:cs` needs `csc.exe` from the .NET
Framework and is not part of `npm run verify`.

For the optional [Christmas Tree regression check](docs/superpowers/plans/2026-11-23-christmas-tree-scene.md#scene-and-shader-mutations),
run `npm run verify:tree`. This runs the tree tests once unchanged
and then with each of 65 deliberate changes. It leaves the checkout untouched.

`verify` and `verify:render` run against `mock-sb-server.mjs`, not against Streamer.bot.
Each starts its own mock on side ports (7476 and 8090), and stops with a message if
something already answers there. The mock models these things, as they were measured on
Streamer.bot 1.0.7:

- The reply to a `DoAction` is sent when the action is queued, not when it has run, and
  it names the queue the action is in.
- An action that does not exist gets Streamer.bot's error reply.
- A sync replay is broadcast to every connected page, not only to the one that asked.
- The mock uses `JSON.parse` to check the same cases as the C# reader. Both use the
  `timbre:empty` response so the dock can distinguish a first save from a slow
  replay. Older actions stay silent on an empty cache.
- The mock exercises the [exact JSON fallback](docs/EFFECTS.md#wire-format-for-driving-timbre-from-elsewhere)
  for literal timestamps, deeply nested objects and large numbers.
- An overlap mode, off by default: two requests for `Timbre Push` that arrive together
  run with one request's arguments, which is what Streamer.bot's default queue does.

It does not model:

- Streamer.bot's own C# compiler. `verify:cs` compiles the action with the .NET
  Framework's compiler against a stand-in for `CPH`; compiling it in Streamer.bot is
  still the test that counts.
- Real timing. The mock answers at once, or after a fixed delay a test sets.
- OBS's browser. The render suite drives Edge or Chrome with a fake microphone that is
  always granted, so the microphone check in docs/SETUP.md still has to be done in OBS.

### What a change to the audio input does to the effects

`tools/compare-input.mjs` is a development script. It feeds the same recorded signals, sample
for sample, to two builds of the overlay (a git ref, and the working tree) through the real
`AnalyserNode` of each, and reports per effect the levels each reader derives from the sound
and the pixels that differ:

```
node tools/compare-input.mjs --ref <git ref> --out <folder>
```

- The signals (made in `tools/input-replay.mjs`): a speech-like
  voice at 150 Hz and one at 220 Hz, a kick with a hi-hat, a simple band (bass notes, chords,
  hi-hats), a tone rising from 60 Hz to 12 kHz, and silence. Six seconds each.
- `levels.txt`: the 32 values of each build, and every reader's level old against new with
  its limit (`tools/input-readers.mjs` lists the readers; `npm run verify` checks that each
  line it mirrors is still in the effect's file).
- `compare.txt`: per effect, the share of pixels that differ and the change in light, sorted
  from most changed to least. `sheets/<effect>.png`: old on the left, new on the right, a
  row for each signal pictured (`--signals`).
- `state.txt` (`--steps record,state --only <kit scenes> --watch <fields>`): fields of a
  scene's state (what its `debug()` reports) read on every frame of every signal, old
  against new: the least, middle and greatest value, and for whole numbers how often they
  change. A field that is a list is summed up over its values, with how far one of them
  moves in a second (`now.3` reads one value of it). `--idle <seconds>` adds a run with the
  mic off and Idle animation on, and `--frames` writes every frame's values to
  `state-frames.json`.
- It serves the pages itself on the suites' side port (7476), so it must not run while a
  suite does. It never contacts Streamer.bot.

`npm run verify:render` uses the same signals: it records the speech and the sweep through
the real analysis, checks the slices against a 64-point `AnalyserNode`, and holds a frame of
18 effects (at least two for each way of reading the sound) to the numbers stored in
`tools/input-expectations.json`. After a look is changed on purpose, write them again with
`node tools/compare-input.mjs --steps record,render,expect` and say so in the change.

## Author & support

Built by **Ashe "Flash" Galatine**.

- Email — [AsheJunius@gmail.com](mailto:AsheJunius@gmail.com)
- X — [@FlashGalatine](https://x.com/FlashGalatine) · BlueSky — [@projectgalatine.com](https://bsky.app/profile/projectgalatine.com)
- Twitch — [FlashGalatine](https://www.twitch.tv/FlashGalatine) · Discord — [Project Galatine](https://discord.gg/K6pRfSvu2Q)
- Support — Patreon [ProjectGalatine](https://www.patreon.com/ProjectGalatine) · CashApp [$ProjectGalatine](https://cash.app/$ProjectGalatine)

## License

MIT — see [LICENSE](LICENSE). Third-party: three.js (MIT) and the Audiowide font
(SIL OFL 1.1) — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Their licence texts
are `overlay/vendor/LICENSE-three.txt` and `overlay/fonts/OFL.txt`.
