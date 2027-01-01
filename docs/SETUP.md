# Timbre — Streamer.bot setup

Tested against Streamer.bot **1.0.7** on Windows. Two SB surfaces are used: the HTTP
Server (static files) and the WebSocket Server (config relay). No plugins, no Node process.

## 1. Enable the two servers

**Servers → HTTP Server**: enable, port `7474` (default). Add four Path → Folder maps
(SB's HTTP prefixes are one flat namespace shared by every component — Timbre claims
`timbre-*`):

| Path | Folder | Needed for |
|---|---|---|
| `timbre-overlay` | `<repo>\overlay` | the overlay pages, and the preview inside the dock |
| `timbre-shared`  | `<repo>\shared` | the overlay pages and the dock: both load `viz-config.js` and `panel-client-sb.js` from it |
| `timbre-control` | `<repo>\control` | the dock |
| `timbre-spike`   | `<repo>\spike` | the mic check in step 3, once at setup; nothing else loads it |

The pages ask for `/timbre-shared/...` and the dock's preview for `/timbre-overlay/...` by
those exact names, so those two paths cannot be renamed. Once the mic check has passed,
the `timbre-spike` map can be removed.

**Servers → WebSocket Server**: enable, `127.0.0.1:8080` (default), **authentication OFF**
(the overlay transport doesn't authenticate).

For a different WebSocket port, append `?sbport=<wsport>` to each HTTP page
URL. A script can also set `window.__SB_WS_URL` before the transport loads.
The dock passes the effective local port to the preview and copied sources.
If a custom address cannot be expressed as a local `sbport`, the dock leaves
the preview blank and explains why Copy is unavailable.

### Choosing the right bot

**If two profiles use the same address**, give them distinct instance names.
Add `?sbinstance=Studio%20A` to **every** dock and source URL for Studio A,
using the exact name in Streamer.bot. Encode spaces as `%20` and a literal
plus as `%2B`. If the address already has a `?`, append `&sbinstance=Studio%20A`.
Do this even for a source that follows the dock. An effect pin sets the look only.
Cloned profiles can share the same instance ID. Use separate ports if you cannot
give them distinct names.

On a dedicated address you can omit the name. A page remembers the first
valid Hello name and ID until reload. An unnamed dock enables edits only
after the subscription succeeds. Both the preview and **Copy source address**
carry the verified or explicitly requested name. Opening a new preview
while disconnected waits for the dock to verify the connection. After an
identity mismatch the dock clears the address field and disables Copy until
the original instance returns. A previously copied address carries only the
name. Check the active profile before using it.

If the profile changes, open pages keep their existing picture, microphone
and pending edits. Before switching, wait for the dock to confirm the last
change, close it and the preview, and unload the sources. A hidden source
can still be capturing. Check the new profile before opening its pages.
Names prevent mix-ups but cannot authenticate a bot. Keep the servers local.

## 2. Create the action

Actions → Add → name it **exactly `Timbre Push`** (every page calls it by name; with a
different name no page gets the saved settings, and the dock's status line says
"Action missing"). Add one sub-action:
**Core → C# → Execute C# Code**, paste all of [../actions/timbre-push.cs](../actions/timbre-push.cs),
click **Compile** — it must succeed. Uses only SB's default reference set (no
Newtonsoft, no References-tab additions).

**Put the action in a blocking queue.** In Streamer.bot's action queues, add a queue
(call it `Timbre`) with **Blocking** turned on, then set that queue on `Timbre Push`.
Do not leave it in the default queue. In the default queue Streamer.bot can run two
requests for the same action at once, and when it does, both runs see one request's
arguments: a change made in the dock can be lost, or an older config can be the last one
broadcast. A blocking queue runs them one at a time, in the order they arrived. Measured
on Streamer.bot 1.0.7 with a test action: two back-to-back requests mixed their arguments
in 25 of 25 tries in the default queue, and in 0 of 25 in a blocking queue, whether they
came from one page or two.

State lives in one persisted global variable, `timbre.config` (the full config JSON as a
string). Deleting it does not reset anything that is already open. The
action signals the empty cache on the next sync.

- a page loaded afterwards starts on the defaults;
- overlay pages and the dock that are already open keep the settings they have until
  they are reloaded;
- the next change made in an open dock saves that dock's settings again, all of them.

A queue receipt alone cannot tell the dock whether a saved value exists. It
waits for a replay or an explicit `timbre:empty` before sending any edits.
An older action with an empty cache stays silent. Keep the dock open to retain
unsent edits, check the mapping and queue, then install the action that supports
`timbre:empty` as described under [Updating](#updating). Do not delete a
saved value to resolve a slow sync.

To put everything back to defaults: delete the variable, then refresh every overlay
source and reload the dock before changing anything in the dock.

## 3. CEF mic check (do this once)

OBS's embedded Chromium has **no permission prompt** for `getUserMedia`. Before wiring
the real overlay, add a Browser Source pointed at:

```
http://127.0.0.1:7474/timbre-spike/mic-test.html
```

(width 800 × height 600, "Control audio via OBS" **unchecked**). You should see
**GRANTED**, the RMS bar moving when you speak, your device list with labels, and a
WebGL renderer string. Also worth checking while you're here:

- Add the spike **twice** — both sources should capture the same mic concurrently
  (the 300×220 and 1440×1080 / 1920×1080 overlays may run together).
- Toggle "Control audio via OBS" — the visualizer emits no audio, but confirm no
  monitoring weirdness on your build.

If it shows **DENIED — NotAllowedError**, the overlay's self-capture path won't work in
your OBS build. Fallbacks, in order: launch OBS with the
`--use-fake-ui-for-media-stream` flag (auto-accepts media requests); or run the overlay
in a normal browser window captured via Window Capture; or open an issue — a small
sender-page + relay sidecar variant is the designed fallback.

## 4. Add the OBS sources

- **Overlay** (Browser Source):
  `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-300x220.html` (300×220),
  `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-1440x1080.html` (4:3) or
  `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-1920x1080.html` (16:9 — same
  element sizes as the 4:3 page, wider canvas). **Both big pages fit any source size**:
  set the Browser Source to 1440×1080, 960×720, 720×540 … (4:3) or 1920×1080, 1280×720,
  960×540, 640×360 … (16:9) and the page scales to it uniformly, letterboxing if the
  source's aspect doesn't match.
  Must be the `http://` URL — a local `file://` source could neither load the shared
  scripts nor take `?sbport=` overrides.
- **Control panel** (Docks → Custom Browser Docks):
  `http://127.0.0.1:7474/timbre-control/control.html`.

A source with `sbinstance` waits for settings or an explicit empty response
from the matching bot before starting its microphone. If the first read
goes unanswered it tries again after five seconds, doubling the delay up to
one minute. No dock is required. A damaged cache requires recovery in the
dock or in Streamer.bot. A source without a name starts capture immediately.

The status reads `WAITING` while acquiring, `LISTENING` when active and
`MIC DENIED` if capture fails. On disconnect, the overlay keeps drawing
with its last settings and retries the connection with backoff.

### Several visualizers in one scene

By default every overlay page shows what the dock shows. To put two or more visualizers in
one OBS scene, each with its own look, give each Browser Source an address that carries its
look. The easy way is the dock's button:

1. Set the dock to the look you want, using the sliders and the preview. Matrix text that is typed but not yet applied with **Apply text** is not in the address.
2. In the dock's **OBS source for this look** section, pick a page size (300×220, 1440×1080
   (4:3) or 1920×1080 (16:9); the last is chosen by default) and click **Copy source
   address**. The address also appears in the read-only field below the button, selected,
   so that if the clipboard is refused inside the OBS dock you can select it there and copy
   it by hand. The note under the field says `Copied.` or `Select the address and copy it.`
3. Paste it as the URL of a new Browser Source (sized as in section 4: a 300×220 address needs a 300×220 source).

The address names the visualizer and every setting of the look, for example:

`http://127.0.0.1:7474/timbre-overlay/mic-visualizers-1920x1080.html?visualizer=rose&showBorder=0&gain=150`

A source with an address like that keeps its visualizer and settings whatever the dock is
changed to later. A source with no such parameters behaves as before and follows the dock.
You can use the same visualizer in two sources with different settings.

**To change a pinned source's look**, set the dock to the new look and copy a new address,
or edit the parameters in the source's address by hand. A parameter you delete from the
address makes that setting follow the dock again, so `?showBorder=0` alone follows the
dock's visualizer and everything else.

The parameters, all optional:

| Parameter | Value | Example |
|---|---|---|
| `visualizer` | the effect's id: its name in lowercase with hyphens, which is not always the name the dock's picker shows (see below) | `visualizer=rose` |
| a top-level number: `bars`, `bounce`, `gain`, `colorSpeed`, `colorHue`, `bgOpacity`, `effectBgOpacity` | a number | `gain=150` |
| a top-level toggle: `idleAnim`, `showLabels`, `showChevrons`, `showDecorations`, `showBorder` | `1` (on) or `0` (off) | `showBorder=0` |
| `afterglow` | a number | `afterglow=0.8` |
| `placement.x`, `placement.y`, `placement.size` | a number | `placement.size=140` |
| `<visualizer id>.<knob>` | a number, or text for a text knob such as Matrix's text (see below) | `rose.cameraDrift=20` |

- The ids and knob names are not shown in the dock: the picker shows names, and for some effects the id differs from the name (the "Pride flag" is `pride-ribbon`, the "Fourth of July flag" is `july-fourth-stripes`). Typing `visualizer=pride-flag` or `visualizer=Rose` would be ignored. The easy way to get them right is to copy an address with the button and read the ids and knob names from it.
- A number outside a setting's range is held to the nearest end of the range.
- A parameter with an unknown name, a value of the wrong kind (such as `showBorder=yes`) or
  a visualizer or knob that does not exist is ignored; the page carries on and the rest of
  the address still applies. Add `sbdebug=1` to the address to have the page log, in the
  browser console, the parameter names it ignored.
- The microphone is never part of the address. **Every source uses the microphone and the
  Microphone processing choice set in the dock**, even if the address names a device.
- The button includes the instance name and any configured `sbport`. The
  preview also inherits `sbdebug=1`. These parameters do not pin a look.

**Measure the scene off air.** Start empty and add one source at a time. In
OBS Stats, check render time and missed frames. Watch each effect too. A
source can slow down while OBS still meets its output rate. Check with the
preview open and closed. Each loaded page has its own microphone session.
Hiding a source can keep it loaded. Enable **Shutdown source when not visible**
to release it and allow time for the next load. See the
[capacity results and repeatable test](OBS-CAPACITY.md) for one machine.

### Long Matrix messages

If the dock warns that the address is long, shorten the text or keep it in
Streamer.bot. A long address can be cut off in the OBS URL field or rejected
by the server (HTTP 414). Encoding can expand one character into nine or
more characters in the address. The warning at over 8,000 characters is
an early warning. It does not define the server limit.

1. Select Matrix in the dock, choose **Messages (one per line)**, enter the
   message and click **Apply text**. Wait for the save to finish.
2. Pin the effect and mode but leave `matrix.messages` out of the address.
   For example, on a single bot with the default ports, use
   `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-1440x1080.html?visualizer=matrix&matrix.mode=messages`.
   Keep `sbport` and [`sbinstance`](#choosing-the-right-bot) where required.
3. Reload the source. Check the picture, then change the dock's effect. The
   pinned source stays on Matrix and takes any later message edits from
   that bot. To keep different text in each pin, use shorter messages and
   verify each complete address after saving and restarting OBS.

## 5. Drive it

Everything in the control panel pushes live: effect picker, per-effect knobs, scene
placement, matrix text, global sliders/toggles, the mic device and its Microphone processing toggle. Device labels need a one-shot mic grant in the dock — click **Refresh** next to
the device dropdown.

All overlay pages share the microphone selection. When the chosen input is listed,
Timbre requests that exact device. If its ID has changed, Timbre tries to match the
label. With a missing or hidden input the browser can use the system default.
**Check which input is responding** before going live. `LISTENING` only confirms
that a microphone opened.

On a device change, a page using a substitute checks for the saved device
ID again. This includes a second USB microphone with the same label. If the
wrong input stays active, use **Refresh** and select the microphone again.
Test each large page with processing both on and off.

**Microphone processing** (under the device, in the dock's Microphone section) is what the
browser does to the microphone before the overlay sees it:

- **On** (the default, and what Timbre has always done): the browser's echo cancellation,
  noise suppression and automatic gain. Quiet sounds are gated and loud and soft are evened
  out, so the effects sit still when the room is quiet.
- **Off**: the raw microphone. It is truer to the sound, but it lets room noise through in
  quiet moments (a fan, a keyboard), so an effect may stir when nobody is speaking. If the
  effects read too strong or too weak after the change, set **Gain**.

Changing it re-opens the microphone on every overlay page (`WAITING` for a moment, then
`LISTENING`). It is saved with the other settings. A microphone that cannot be opened raw
is opened with the processing on instead, and the overlay page's console says so.

## Updating

Do it in this order. The changelog entry of each release names the folders that changed
and says whether the action must be pasted again.

Before updating, [check each installation](INSTALLATION-CHECK.md) and back up
its pages, action, queue, mappings and saved settings. Repeat the comparison
after updating, then check delivery and the picture in preview.

1. Wait for pending edits to finish. Close the dock and preview and unload
   the sources. Before any page reconnects to a shared endpoint, put the
   [exact bot name](#choosing-the-right-bot) on each dock and source URL.
   Put connection parameters ahead of long effect settings.
2. **Pages first.** Replace `overlay`, `shared` and `control` together.
   A pull already changes those files if the HTTP maps point to the checkout.
   Reload the dock and refresh all sources, including hidden ones. Check the
   target name and port. Keep other profiles unloaded.
3. **Then the action.** Paste all of [timbre-push.cs](../actions/timbre-push.cs)
   from the same revision into the existing `Timbre Push` step, compile and
   save. Keep the blocking queue and that bot's own persisted settings.
   Repeat separately for the other bot even if both serve the same files.

**The fixes after v1.0.500 require this re-paste**, including installations
that already installed Sprint 15. The action announces an empty cache and
can send the [exact saved text](EFFECTS.md#wire-format-for-driving-timbre-from-elsewhere)
when the host would alter a timestamp or fail to broadcast the object.
Older pages cannot read every such message. Older actions may stay silent on
a fresh installation. Keep pending edits in the open dock until confirmed.

An older saved object can still load. Missing `micProcessing` defaults to on.
A new save must include every top-level setting, so an old dock can get a
partial-config refusal. If settings are damaged, preserve a copy before
editing. Restore that bot's saved value or make a fresh edit in the dock
to replace it with a complete snapshot.

## Troubleshooting

### The dock's status line

Red means the connection is unavailable or the instance check failed. Amber
means a read or save is pending or the action reported an error. The dock
retries unanswered requests every five seconds. After a refusal or damaged
cache it waits for a new edit, valid replay or reconnect.

| The line says | What it means, and what to do |
|---|---|
| `connecting to Streamer.bot…` | The page has only just loaded. If it stays, and the effect list is empty, the dock's scripts did not load: check the `timbre-shared` map. |
| `Streamer.bot offline — retrying…` | No WebSocket connection. Check that Streamer.bot is running, that its WebSocket Server is enabled on `127.0.0.1:8080` with authentication off, and that the dock's URL has `?sbport=` if the port is not 8080. |
| `Wrong Streamer.bot instance.` or missing identity | Check the profile, the exact instance name and the URL. If the bot's ID changed, verify the replacement before reloading. |
| Subscription refused or timed out | Check the expected bot and server settings. A socket alone cannot receive settings. The page reconnects automatically. |
| `Waiting for saved settings.` | The dock retries reads every five seconds and keeps edits local. Check the action version, compilation and queue, especially on a new installation. |
| `Action missing: Streamer.bot has no action named "Timbre Push". Create it (docs/SETUP.md, step 2).` | Streamer.bot answered that no action has that name. The name must match exactly, capitals and space included. |
| `Streamer.bot refused Timbre Push: …` | Streamer.bot answered the request with some other error. The text after the colon is Streamer.bot's own. |
| `Connected, but Timbre Push did not answer. Check that its C# compiled (docs/SETUP.md, step 2).` | The change has not come back. Check the action log, queue and compilation. Keep the dock open while it retries. |
| `Timbre Push refused the settings: not a full config. Reload this dock; if it still happens, re-paste the Timbre Push action (docs/SETUP.md, step 2).` | The dock page and the action are from different versions. See "Updating" above. |
| `Timbre Push refused the settings: over 64 KB.` | The trimmed JSON exceeds 65,536 UTF-16 units. Shorten the Matrix texts. |
| `Timbre Push refused the settings: not valid JSON.` | The action was handed text that is not one JSON object. Reload the dock; if it still happens, paste the action again. |
| `The settings saved in Streamer.bot are damaged. Change any setting here to replace them.` | The saved text is invalid or exceeds 65,536 UTF-16 units. It stays in place until a fresh edit replaces it. Preserve a backup first. |
| `Timbre Push failed inside Streamer.bot — see the Streamer.bot log.` | The action threw an exception. Its text is in Streamer.bot's log, on a line that starts `[Timbre Push] ERROR`. |
| `Timbre Push failed: … — see the Streamer.bot log.` | The same, from an action pasted before release 1.0.189, which sends the exception's own text. Paste the current action. |
| `Saving changes.` | Leave the dock open until the saved values come back. A queue receipt or empty reply cannot confirm a save. |
| `Streamer.bot connected` | The dock is synchronized and has no pending edits. Check the overlay and microphone separately. |

Two things can follow a line:

- `Your changes are kept.` (or `Your changes are kept and will be sent when it is
  back.`): you changed something and no broadcast has carried it back yet. The dock holds
  the changes and sends them when it can.
- A second line, `Timbre Push is in Streamer.bot's Default queue, where a change can be
  lost. Put it in a blocking action queue: docs/SETUP.md, step 2.`: the action works, but
  it is not in a blocking queue. The line goes once it is.

### Other symptoms

If a requested effect is missing, the last effect can stay on screen. If it
fails during startup, the overlay falls back to the bar visualizer. Check the
browser console for the named effect and check that the mapped files match the
release. Restore the missing dependency, then reload the source or replay the
settings. A pinned source can retry the same effect. You do not need to change
the dock's selection.

- **Overlay stuck on defaults** → the `Timbre Push` action name doesn't match, the C#
  didn't compile, SB's WS auth is on, or nothing has been saved yet (no change has ever
  been made in the dock). Open the dock and change a setting: its status line then tells
  the first two apart.
  `?sbdebug=1` on any page logs the transport flow.
- **Black overlay** → check the `timbre-overlay` and `timbre-shared` maps;
  `/timbre-shared/viz-config.js` must load (absolute path — the pages break if only
  `timbre-overlay` is mapped).
- **Empty preview in the dock** → the preview is the 300×220 overlay page, so it needs
  the `timbre-overlay` map.
- **No bars but LISTENING** → wrong mic selected; pick the right device in the dock.
- **A leftover `:8080` after closing SB** → known SB gotcha: child processes it spawned
  can inherit the socket; make sure nothing SB started is still running.
