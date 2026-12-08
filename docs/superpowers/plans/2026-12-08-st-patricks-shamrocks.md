# St Patrick's Day scene: implementation plan

The spec is `docs/superpowers/specs/2026-12-08-st-patricks-shamrocks-design.md`. The spike is
`_audits/2026-11-10/timbre-gallery/spikes/shamrocks.js`, its README and brief
`_audits/2026-12-07/shamrocks-spike/`. The precedent is Valentine's Day (`21dcd59..6f4775b`).

## Global constraints

- Work only in the worktree `.worktrees/shamrocks` on `feat/shamrocks-rainbow` (cut from `main`
  `c325952`). The live checkout is OBS's; never change it. No push, tag, version or Release commit.
- No `.html` file is edited with an editor tool: the three overlay pages are patched by a small node
  script.
- Two sibling branches rebuild Easter and Día de Muertos at the same time and touch the same shared
  files. Additions there are contiguous blocks; only lines about `st-patricks-shamrocks` change;
  where a list names the three old seasonal effects only this id is taken out.
- Checks are written first and must bite: each is broken on purpose in a detached worktree
  `.worktrees/shamrocks-mut`, never in the branch.

## Files

- `overlay/shamrocks.js` (new): the arithmetic and `definition()`.
- `overlay/factories/st-patricks-shamrocks.js`: the kit's one line.
- `overlay/mic-visualizers-{1920x1080,1440x1080,300x220}.html`: load `shamrocks.js` after
  `valentine.js`.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and `VIZ_SCENES`; its defaults with Shower
  sensitivity and Camera drift.
- `tools/input-readers.mjs`, `tools/input-replay.mjs`, `tools/input-expectations.json`: the old 2D
  effect's places taken out; the new scene's eight voices as a group of their own.
- `verify.mjs` (section 26i), `verify-render.mjs` (its own block; the texture count; the slow list).
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md` (under Unreleased).

## Tasks

1. Spec and plan (this).
2. The module: the spike's arithmetic taken out of three.js into a field state stepped at 1/60 s;
   the bow's circle worked out from the module's own camera; `dress()` into a sheet; `definition()`.
3. The wiring: factory, pages, config, tools lists.
4. Node checks (verify.mjs) for the view, settings, the field's making, the bow, the ear, the level
   and the shower, the clover, the wall, the coins, the thump and its accents, idle, the small page,
   the scene through its own `build()` and `update()` at several frame rates, the housekeeping.
5. Render checks (verify-render.mjs): the picture on all three pages over dark and light, silence,
   talking, the recorded voices and music, the thump from start to end, every setting, GL
   resources, light pulses counted from rendered frames, the cost, and each weak point's measure.
6. Breaking it on purpose; tightening any check a break slips past.
7. The documents; the spec and this plan corrected to the code's figures.

## Found during the build

(Filled in as the build goes.)

## Breaking it on purpose

(Filled in after the breaks.)

## Final figures

(Filled in from the last full runs.)
