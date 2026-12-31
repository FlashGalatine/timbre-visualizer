# Checking a Timbre installation

Run the check separately for each Streamer.bot 1.0.7 installation. Keep a copy
of the intended release outside the folders served by the bot. Use that
copy to compare against a deployed version. A pull or checkout changes files
immediately if the server maps point into that checkout.

## Read-only comparison

The comparison tool uses Node.js 20 or later. From the release folder,
run `npm ci` once. The overlay and bot do not need Node.js.

```powershell
node tools/check-installation.mjs --data 'C:\StudioA\Streamer.bot\data' --instance 'Studio A'
```

Use the actual data folder and the exact instance name. The default mode
reads `settings.json` and `actions.json` plus the mapped files. It checks

- the name, presence of an instance ID and loopback HTTP and WebSocket settings
- one enabled `Timbre Push` with no triggers, concurrency disabled and a
  single enabled C# step in its own blocking queue
- the embedded source against `actions/timbre-push.cs` after normalizing line
  endings and trimming outer whitespace
- the HTML, JavaScript, CSS and font bytes under each of the three runtime
  maps. The optional `timbre-spike` mapping is for setup only.

Add `--online` only when that bot is running. The tool checks the WebSocket
Hello against both saved identifiers before sending `GetActions`, compares
the enabled action's ID and fetches the same assets over local HTTP. It
declines redirects. No action runs, no global is read and no settings change.

```powershell
node tools/check-installation.mjs --data 'C:\StudioA\Streamer.bot\data' --instance 'Studio A' --online
```

`ok` applies only to the requested checks. `online: null` means the online
checks did not run. Exit 0 means the requested comparison matched, 1 means
a mismatch or an incomplete online check, and 2 means the tool could not
read the inputs. The report leaves out local paths, identifiers, settings
values, code and credentials. A mismatch is a reason to inspect the
installation. Keep a customized action or queue for review before replacing it.

## Update and prove delivery

1. Verify that the intended profile and collection are selected and all
   outputs are idle. Record program and preview. Privately back up the
   bot's pages, HTTP mappings, action, queue and that bot's own
   `timbre.config`, plus the relevant OBS dock and source definitions.
2. Finish pending edits. Close the dock and preview and unload the sources.
   Follow [Updating](SETUP.md#updating). Serve **all three folders first**,
   refresh every page, then paste the release action into the existing
   step, compile and save. Keep its dedicated blocking queue. Set
   [`sbinstance`](SETUP.md#choosing-the-right-bot) on every shared endpoint.
3. Rerun the comparison with `--online`. Check actual compilation, queue
   execution, echo, a second source joining during an edit, refresh and
   a cold restart in the [off-air checklist](REMEDIATION-PLAN.md#off-air-acceptance).
   Use temporary preview sources. Watch the selected input and verify
   the picture. A loaded browser or a successful queue receipt alone
   cannot prove either.
4. Rehearse an empty or damaged cache and a simulated save failure only
   in disposable copies. To roll back, unload the pages and restore
   the previous files, maps, action, queue and that bot's own settings
   together. Restore URLs and OBS selections. Reload and confirm the
   prior effect, gain and input. Keep failed combinations off air.

### Independent acceptance record

Use one copy of this table per installation. Keep the completed version
private if it contains profile details. Record each result as **pass**,
**fail** or **untested** and attach a timestamp and tested release.

| Check | Result | Evidence |
| --- | --- | --- |
| Correct bot, profile, collection, program and preview | | |
| Idle outputs and private backup | | |
| Saved comparison, HTTP bytes and active action | | |
| Paste, compile, save and blocking queue | | |
| Echo, second source, refresh and restart | | |
| Pinned and following sources, group visibility and framing | | |
| Selected microphone on both large pages, processing on and off | | |
| Denial, disconnect, return and shutdown | | |
| Dock preview, hide/show, unload and return to each bot | | |
| Restore, operator approval and any exclusions | | |

## Sprint 16 rehearsal

On 31 December 2026 the same procedure was exercised in two disposable
Streamer.bot 1.0.7 installations with distinct names, a shared instance ID
and separate settings. The portable OBS 33.0.3 profile and collection were
both named `TimbreTrial`. No live installation was replaced.

| Observation | NFC copy | Galatine copy |
| --- | --- | --- |
| Three maps, 96 matching HTTP assets, compiled action and blocking queue | Pass | Pass |
| Full update, second page joining an edit, echo, refresh and bot restart | Pass | Pass |
| Empty, partial, malformed and oversized input, damaged cache and recovery from a simulated write failure | Pass | Pass |
| Chrome synthetic track, processing on and off, permission denial and retry | Pass | Pass |
| Portable OBS group, two pins plus a follower, preview close, hide/show and reload | Pass | Pass, temporary scene |
| Physical input, production placement and operator review | Untested | Untested |

During three handoffs on a reused endpoint, the dock, its preview and the
sources sent no requests to the wrong bot. Each held edit went to its
original bot. In OBS, the 1440 × 1080 grouped source unloaded with shutdown
enabled. Its next activation created a fresh page. With shutdown disabled,
all three hidden TEST pages kept a track and audio context each. Enable
**Shutdown source when not visible** where the extra startup time is
acceptable. Closing the preview released its track and context.

The HTTP comparison used unmodified pages. The OBS trials then injected
a synthetic audio provider and measured canvas pixels in those temporary
pages. The test signal proves the capture path works with that provider.
Check microphone permissions, routing, framing and the actual image again
on the target installation. Keep the existing NFC and Galatine settings
separate and apply the Sprint 15 action update to each when deploying.
