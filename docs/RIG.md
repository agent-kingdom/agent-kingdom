# Jointed puppet (KISRig)

[Polski](RIG.pl.md)

`public/core/rig.js` is the shared puppet engine. A skin describes a skeleton, parts and motion clips. The engine
samples each clip, solves two-bone IK for arms and legs, and writes plain CSS `@keyframes`. No JavaScript runs per
frame. Ateny is the first client (`public/themes/ateny/rig/`, painted raster parts). Antyk and Naparstkowo can build
their own puppets on the same engine with vector parts.

Every skin makes its own instance, with its own class and keyframe prefix and its own CSS scope. Two skins on one
page never collide. This matters because Ateny loads all Antyk files first (`base: 'antyk'`).

## Contents

- [How it works](#how-it-works)
- [API](#api)
- [`KISRig.create(cfg)`](#kisrigcreatecfg)
- [Skeleton](#skeleton)
- [Parts](#parts)
- [Clips](#clips)
- [Routing and variants](#routing-and-variants)
- [Tiers](#tiers)
- [render](#render)
- [Pairs](#pairs)
- [Lazy costume sets](#lazy-costume-sets)
- [Off-screen culling](#off-screen-culling)
- [Gait](#gait)
- [Vector skins: passes, layers, skin bones](#vector-skins-passes-layers-skin-bones)
- [New skin, step by step](#new-skin-step-by-step)
- [Preview and testing](#preview-and-testing)
- [Ateny](#ateny)

## How it works

1. A clip file calls `R.clip(name, def)`. A clip is a list of timed keys: targets for the pelvis, hands and feet,
   plus a few angles.
2. `compile()` runs once after all files are loaded (or lazily from `render()` and `puppet()` when something
   changed). For each clip it:
   - fills missing fields forward and backward (`normalize`);
   - samples the clip about every 1/30 s, plus every key time;
   - solves each sample (`solve`: pelvis and torso give the shoulders, `ik2` gives the arm and leg angles);
   - unwraps angles so they never spin a full turn (`unwrap`);
   - drops samples that linear interpolation reproduces within a per-bone tolerance (`simplify`, Douglas-Peucker;
     key times are always kept);
   - writes `@keyframes <ns>-<clip>-<bone>` with `linear` timing. Easing is already baked into the samples.
3. Everything goes into one `<style>`. Animations sit inside `@media (prefers-reduced-motion: no-preference)`. The pose
   at t = 0 sits outside it, so with reduced motion every figure still shows a readable working pose.
4. `render()` returns the figure markup: one `<g>` per bone, each holding its part. A clip applies to a figure through
   CSS selectors on the engine's `.w` element (`act-*`, `hero`/`peltast`, `data-v`, `data-role`).

## API

Module (pure functions, no instance needed):

| Member | Signature | What it does |
| --- | --- | --- |
| `KISRig.create` | `(cfg) → R` | new skin instance (below) |
| `KISRig.gait` | `(cfg) → G` | gait generator synced to the engine speed ([Gait](#gait)) |
| `KISRig.motion` | `() → { speed, factor: { hero, helper, carry, sail }, dwellMs, loopPauseMs }` | engine motion constants: `window.KISMotion` (`core/themes.js`) with built-in fallbacks (3.1; 1, 1.15, 0.7, 0.75; 4000; [1400, 1600]) |
| `KISRig.ik2` | `(S, T, a, b, bend = 1) → { th1, th2, joint, end, over }` | two-bone IK from start `S` to target `T`, bone lengths `a`, `b`; `bend > 0` bends the joint towards +x (knee), `< 0` towards −x (elbow); `over` = how far the target was out of reach |
| `KISRig.bezier` | `(x1, y1, x2, y2) → (x) → y` | CSS-style cubic-bezier |
| `KISRig.EASE`, `KISRig.easeOf` | `{ linear, in, out, inout }`, `(e, name, tag) → fn` | key easings |
| `KISRig.normalize` | `(name, def, S, tag, gaitActs, extra = []) → keys[]` | full keys of a clip; `extra` = names of extra channels (skin bones) |
| `KISRig.sampleKeys` | `(keys, t) → pose` | pose at time `t` |
| `KISRig.solve` | `(pose, S, warn?) → { joints, bones }` | joint positions and bone transforms |
| `KISRig.unwrap`, `KISRig.simplify` | `(V, dims)`, `(T, V, tol, forced) → idx[]` | curve helpers |
| `KISRig.seedVars` | `(seed) → { v, d, s }` | variant 0–3, phase offset 0…−24 s, tempo 0.92–1.08 |
| `KISRig.instances` | `R[]` | all instances made on this page |
| `KISRig.active` | `() → R \| null` | the instance whose `cfg.theme` is `<html data-theme>` (the last one made, if several) |
| `KISRig.byTheme` | `(key) → R \| null` | the instance with `cfg.theme === key` |
| `KISRig.rotv` | `([x, y], deg) → [x, y]` | rotation helper (for `auto` of skin bones) |

Instance `R = KISRig.create(cfg)`:

| Member | Signature | What it does |
| --- | --- | --- |
| `R.clip` | `(name, def) → R` | registers a clip; a later clip with the same name replaces it |
| `R.compile` | `() → boolean` | compiles every clip into the stylesheet; `false` while the skeleton is missing |
| `R.render` | `(opts) → string` | figure markup for `figure.render` (CONTRACT §3.1) |
| `R.puppet` | `({ tier, team, seed, mirrored, hero, tool, ctx }) → { body, propsB, propsF }` | the puppet alone, without shadow and flag; `tool` = markup for the load slot (`cfg.toolSlot`), `ctx` = fields added to every part and prop `ctx` |
| `R.poseAt` | `(name, u) → joints` | joints of a clip at loop fraction `u` (0…1), in units relative to the root bone, plus `root`, `rot`, `face` (only when the clip has it) and `extra: { <boneId>: values }` (only when the skin has `extraBones`) |
| `R.pairs` | `() → void` | re-checks paired stations now (it also runs by itself on the map) |
| `R.partOf` | `(set, key, side, withBase = true) → part` | part lookup (status set, then `base`) |
| `R.warnOnce` | `(msg)` | console warning once per message |
| `R.parts`, `R.clips`, `R.skeleton`, `R.extraBones`, `R.routes` | getters | part data, clip map, computed skeleton, skin bones, clip name → root selectors |
| `R.lazySets` | value | `true` when lazy costume sets are on (`cfg.lazySets` and a browser with `MutationObserver`) |
| `R.setRules` | getter | costume → selectors that decide when it is attached, from the last `compile()` (`null` before it) |
| `R.syncSets` | `() → void` | re-checks every puppet in the document now (the observer normally does it) |
| `R.checkSets` | `() → { roots, sets, attached, wrong }` | dev and measurement check: `wrong` = groups attached when no clip needs them, or detached when one does |
| `R.ns`, `R.root`, `R.rootClass`, `R.cls`, `R.kinds`, `R.passes`, `R.scope`, `R.theme`, `R.tiers`, `R.isMap` | values | the instance's names and settings (`R.cls = { bone, prop, set, base, tier }` class prefixes) |

## `KISRig.create(cfg)`

Only `bones` and `parts` are required. All other fields have defaults.

| Field | Default | Meaning |
| --- | --- | --- |
| `ns` | `'rig'` | keyframe prefix (`<ns>-<clip>-<bone>`), CSS variables `--<ns>-t`, `--<ns>-d`, `--<ns>-s`, `--<ns>-tm`, classes `<ns>-<tier>`, `<ns>-banner`, `<ns>-off`, `<ns>-flip`, pass groups `<ns>-<pass>`; also the root class unless `root` is set |
| `root` | `ns` | root class of the puppet that clip selectors target (`.w.act-forge .<root>`), e.g. `'np-rig'` |
| `rootClass` | `''` | extra classes written before `root` on the puppet root, e.g. `'rig'` (core `legend.js` puts `data-v` on `.rig`) |
| `cls` | — | overrides of class prefixes `{ bone, prop, set, base, tier }` (defaults `<pfx>-`, `<pfx>p`, `<pfx>s`, `<pfx>b`, `<ns>-`), e.g. `{ prop: 'ak-rp', set: 'ak-rs', base: 'ak-rb', tier: 'ak-t-' }` |
| `passes` | — | e.g. `['ol', 'fill']`: the bone hierarchy is built once per pass ([Vector skins](#vector-skins-passes-layers-skin-bones)) |
| `extraBones` | `[]` | array or function → skin bones (cape…) ([Vector skins](#vector-skins-passes-layers-skin-bones)) |
| `toolSlot` | `''` | `'N'` or `'F'`: one `<g class="tool">` (the engine's load slot, `figure.tool`) at the grip of that hand, over the hand |
| `pfx` | `ns` | class prefix of bones and parts: `<pfx>-<bone>`, props `<pfx>p` / `<pfx>p-<clip>-<name>`, costume parts `<pfx>s` / `<pfx>s-<set>`, status parts `<pfx>b-<bone>` |
| `scope` | `''` | selector put before every compiled rule, e.g. `'html[data-theme="antyk"]'` |
| `theme` | — | skin key. The map scan and pairs only run when `<html data-theme>` is this skin. The preview page picks the instance by it |
| `tag` | `'KISRig'` | name in console warnings |
| `styleId` | `'<ns>-clips'` | id of the `<style>` element |
| `css` | `''` | extra fixed CSS appended to the sheet |
| `baseCss` | `false` | `true`: the engine adds the fixed puppet rules itself, scoped (`transform-box`, hidden props and costume parts, unmirrored `<ns>-flip`, `will-change`, pause for `<ns>-off`). Ateny keeps these rules in `rig/rig.css` instead |
| `bones` | — | object or function → skeleton dimensions ([Skeleton](#skeleton)) |
| `parts` | — | object or function → `{ sets: { base, <tier>…, <costume>… }, props }` ([Parts](#parts)) |
| `drawPart(part, ctx)` | vector | markup of one part ([Parts](#parts)) |
| `propPart(p, ctx)` | `parts.props[p.src]` via `drawPart` | markup of a prop that has no `svg` |
| `skipProps(clip, ctx)` | — | `true` skips the clip's props in this puppet (Ateny: litter props only on royals) |
| `kinds` | `{ hero: 'hero', helper: 'peltast' }` | `.w` classes that pick `durHero` / `durHelper` |
| `variants` | `4` | number of `data-v` variants |
| `gaitActs` | `['walk', 'carry']` | acts whose pelvis comes from the gait (no soft straightening of shallow dips) |
| `pairs` | `[]` | groups of station roles that fight or work as a pair, e.g. `[['spar-a', 'spar-b']]` |
| `tiers` | `['poor', 'modest', 'rich']` | tiers shown together in the preview with `tier=all` |
| `onScan(g, { k, off })` | — | called for every `.w` on each map scan ([Off-screen culling](#off-screen-culling)) |
| `view` | `true` | `false` turns the map scan off |
| `lazySets` | `false` | `true`: a costume group is in the DOM only while a clip that shows it matches the puppet ([Lazy costume sets](#lazy-costume-sets)) |
| `onSetAttach(el)`, `onSetDetach(el)` | — | called when a costume group is put back into the DOM or taken out (with `lazySets`) |
| `render` | `{}` | hooks of `render()` ([render](#render)) |

## Skeleton

The bone tree is fixed (one humanoid seen from the side, facing +x). Skins choose its dimensions:

```
root > hip > [ armF > uaF > faF > handF,
               thighF > shinF > footF,
               thighN > shinN > footN,
               skirt,
               torso > ( head, uaN > faN > handN ) ]
```

- **N** is the near side (towards the viewer), **F** the far side. The far arm is drawn in front of the legs but behind
  the torso, so its shoulder (`armF`) is an animated translation inside `hip`.
- Units `u`: the feet stand at (0, 0), +y points down. Ateny is about 36 u from the soles to the top of the head.
- Every bone is `<g class="<pfx>-<bone>">` and rotates around its own (0, 0). The joint offset sits in a parent
  `<g transform="translate(…)">`.
- Angle convention: 0° = the bone hangs straight down; positive = clockwise (the bone's end moves towards −x).

`bones` fields (all in u):

| Field | Meaning |
| --- | --- |
| `ua`, `fa`, `thigh`, `shin` | lengths of upper arm, forearm, thigh, shin |
| `ankle` | ankle height above the sole (a foot target in a clip is on the ground; the ankle is `ankle` higher) |
| `hipStand` | `[x, y]` of the hip bone in the standing pose (its `y` is the "stand" height) |
| `torsoAt` | waist joint relative to the hip bone |
| `neck`, `shoulderN`, `shoulderF` | relative to the waist joint |
| `hipN`, `hipF` | hip joints relative to the hip bone |
| `grip` | `[x, y]` of the grip point in the hand bone (tools in `slot: 'toolN'/'toolF'` hang here) |
| `hand`, `torso`, `waist` | optional, informative (Ateny's `cut.py` writes them) |

## Parts

`parts().sets` maps a set name to parts by key. Keys: `torso`, `head`, `skirt`, `ua`, `fa`, `hand`, `thigh`, `shin`,
`foot`, and `hat` (costume sets only). A key may also end in `N` or `F` (`uaN`, `uaF`) for a side-specific part.
Lookup order: the status set (`modest`, `rich`…), then `base`. A far side without its own part reuses the common part:

- a bitmap part (`f`) uses `far`, or the same file name with `_far.webp`;
- a vector part uses `far` (another part object) or itself; the drawing function gets `side: 'F'`.

**Vector part** (default `drawPart`):

```js
{ svg: '<path d="…"/>' }
{ svg: ({ team, tier, seed, mirrored, side, key, bone, set }) => `<path fill="${team}" d="…"/>` }
```

The engine wraps the result in `<g class="…">` with the bone's part class. Draw the part in the bone's own frame: the
joint at (0, 0), the bone hanging along +y (an upper arm from (0, 0) to (0, ua)). `team` is the lower-case team colour
`#rrggbb`. `mirrored` is `false` unless the caller passes it (the engine flips the whole `.w` with `scale(-1,1)`;
use `<ns>-flip` for text that must not mirror).

**Bitmap part** (Ateny): `{ f, w, h, ax, ay, dye }`. The file is relative to the rig folder, `ax, ay` is the joint in
pixels, `px` (in `parts()`) pixels per u. A skin with bitmaps supplies its own `drawPart` (see `ateny/rig/rig.js`,
`partTag`: `<image>`, plus the team-colour bake).

`ctx` passed to `drawPart`: `{ team, tier, seed, mirrored, cls, bone, key, side, set?, later }`. `cls` must end up on
the outer element (CSS shows and hides parts by it). `later: true` marks costume parts that are hidden by default.

## Clips

```js
R.clip('forge', {
  act: 'forge',              // act(s) of the engine (.w.act-forge); '*' = every act without its own clip; array allowed
  where: '[data-role="bag"]',// optional extra condition on .w (station role, CONTRACT §4.3), own group of variants
  selector: '.w.hero.act-walk .rig', // optional: exact root selector instead of act/where/v (scope is added)
  v: 1,                      // optional variant 0–3 (data-v from the seed)
  dur: 6.4,                  // loop length in seconds
  durHero: 0.46, durHelper: 0.4, // optional fixed loop length for hero / helper (no per-figure tempo)
  sync: true,                // optional: delay 0 and fixed tempo: starts at t = 0 when the clip begins (pairs, short loop-end clips)
  gait: true,                // optional: tempo × var(--<ns>-tm, 1) and no soft straightening of the pelvis (walk/carry from the gait)
  set: 'smith',              // optional role costume: its parts replace the status parts (head and feet stay)
  props: { hammer: { slot: 'toolN', svg: '<path …/>' } },
  keys: [ { t: 0, hip: [0, -19.4], handN: [6, -20], show: ['hammer'] }, … ],
});
```

Keys (`t` in seconds; any field left out keeps its previous value; a field that first appears later also applies
backwards, so the clip does not jump from the default):

| Key | Type | Meaning |
| --- | --- | --- |
| `root`, `rot` | `[x, y]`, deg | whole-figure offset and rotation (lying, rowing) |
| `hip` | `[x, y]` | pelvis position (stand ≈ `hipStand`; lower = squat) |
| `hipa` | deg | pelvis tilt |
| `lean` | deg | torso lean relative to the pelvis (positive = forward) |
| `head` | deg | head angle relative to the torso |
| `handN`, `handF` | `[x, y]` | wrist targets (straight line between keys) |
| `handNp`, `handFp` | `[angle, reach]` | wrist as polar around the shoulder: 0° = arm hanging, 90° = horizontal forward; `reach` = fraction of the arm length. Moves on an arc, so a fast swing does not shorten the arm |
| `handNa`, `handFa` | deg | absolute hand angle (interpolated relative to the forearm, so the hand never spins) |
| `footN`, `footF` | `[x, y]` | sole targets (the ground is y = 0) |
| `footNa`, `footFa` | deg | foot angles (positive = toes down) |
| `elbowN`, `elbowF`, `kneeN`, `kneeF` | −1…1 | bend side (`ik2` `bend`); defaults −1 (elbows) and 1 (knees) |
| `skirt`, `skirtS` | deg, `[sx, sy]` | skirt angle and scale; without `skirt` it follows the thighs |
| `shadow` | `[x, sx, sy]` | shadow transform; by default it follows the feet |
| `face` | ±1 | mirrors the whole puppet: `scale(face, 1)` on the root bone (only in clips that use it; values in between squash it, a turn) |
| `<channel>` | number or array | channel of a skin bone (`extraBones[].channel`), e.g. `cape` |
| `show`, `hide` | names | props switched on or off at this key (steps, no fade) |
| `ease` | `'linear' \| 'in' \| 'out' \| 'inout' \| [x1, y1, x2, y2]` | easing from this key to the next (default `inout`) |

Unknown clip, key and prop fields (`contacts`, `note`, `tip`…) are ignored, so they can carry test metadata.

The last key should equal the first, or the loop jumps (the engine warns). Targets out of reach are clamped and
reported once per clip (`cel handN poza zasięgiem`).

Prop fields: `svg` (string or `fn(ctx)`), or `src` (a part from `parts().props`, through `propPart`); placement
`at: [x, y]`, `rot`, `scale`; layer `slot: 'toolN' | 'toolF'` (in the hand, at `grip`; `front: true` draws it over the
hand) or `z: 'propsB' | 'propsF'` (behind or in front of the whole puppet, default `propsF`); `anim: { '0%': 'translate(…)', … }`
(own transform keyframes on the clip's clock). A prop is visible only in its clip's act.

## Routing and variants

- A clip with `act` and no `v` covers every variant of that act.
- If some clips of an act have `v`, every variant 0–3 gets a clip: its own `v`, else the act's clip without `v`, else
  the variants with clips are dealt out in turn. No variant falls back to idle.
- `where` clips form their own group. Their selector is longer, so it wins over the group without `where`.
- `act: '*'` is the fallback for every act. It is written first, with the lowest specificity.
- The seed of the figure gives `data-v`, a random phase `--<ns>-d` and a tempo `--<ns>-s` (`seedVars`), so
  neighbours never move in sync. `dur` is divided by the tempo unless the clip has `durHero`, `durHelper` or `sync`.
- `sync: true`: delay `0s` and fixed tempo. A CSS animation restarts when its name changes, so a figure that enters the
  act starts the clip at t = 0 (loop-end clips of carriers who stand in the act only 1.4–1.6 s). Pairs also reset the
  start time ([Pairs](#pairs)).
- `gait: true`: the loop time is multiplied by `var(--<ns>-tm, 1)` (also `durHero` / `durHelper`), so a skin can match
  the step to the figure scale with one CSS rule, e.g. `.w.peltast.act-walk .np-rig{--np-tm:1.1}`.

## Tiers

The tier (costume level) comes from the model: `window.modelInfo(vendor, model).tier` (`core/model-info.js`):
`poor`, `modest`, `rich`, `royal`. The engine does not pass `tier`; `render()` derives it. Preview pages may force it
(`tier` in `opts`). A skin can override the rule with `render.tierOf(o)`. A tier is just a set name in `parts().sets`;
missing keys fall back to `base`.

## render

`R.render(opts)` accepts the `figure.render` options from CONTRACT §3.1 (`color, hero, toolKey, seed, vendor, model,
effort, tier, zzz, boat`, plus `mirrored`). Undefined options take the defaults: `hero: true, toolKey: '', seed: 0,
zzz: false, vendor: '', model: '', effort: ''`, then `render.defaults`. Output:

```
<g class="<rootClass> <root> <cls.tier><tier>" data-v data-tier data-vendor data-tool style="--<ns>-d:…;--<ns>-s:…">
  shadow, layers.back, <g class="<ns>-banner">layers.banner</g>, <g class="propsB">,
  puppet body, layers.front, <g class="propsF">, layers.over
</g>
```

Hooks in `cfg.render`: `defaults`; `defaultColor` (used when `color` is not `#rrggbb`, default `#b3261e`);
`tierOf(o)`; `alt(o)` (return markup to draw something else instead of the puppet, e.g. Ateny's litter, or `null`);
`layers(o) → { back, banner, front, over }`; `shadow` (markup; default an ellipse with class `shadow <pfx>-shadow`,
driven by the `shadow` bone); `tool(o)` (initial markup of the load slot, usually `figure.tool(o.toolKey)`); `ctx(o)`
(object merged into every part and prop `ctx`, e.g. `{ kind, teamD }`). `o` holds the options plus `team` and `tier`.
The part `ctx` always has `hero` from `opts`.

## Pairs

`cfg.pairs: [['spar-a', 'spar-b']]`: when every role of a group has a working figure (`.w[data-role]`, CONTRACT §4.3),
those figures get `data-paired`. Write the pair clips with `where: '[data-paired]'` and `sync: true`. The engine then
resets their animation start time, so both figures are in the same phase whenever they arrived. A lone figure on a
pair station falls back to the group without `where`. It runs on a `MutationObserver` for `data-role` plus every 4 s.

## Lazy costume sets

A puppet carries the parts of every costume it can wear, and a clip rule shows one (`<route> .<set>-<costume>
{ display: inline }`). Hidden costumes still cost nodes, style and memory: in Antyk about 40 hidden `<image>` per figure
from the modest tier up.

With `cfg.lazySets: true` a costume group (the topmost `.<set>` element in its puppet) is in the DOM only while some clip
route that shows it matches the puppet. Otherwise an empty comment holds its place. The check uses the same selectors as
the CSS rule, so the picture does not change. `R.setRules` shows them.

A `MutationObserver` on the document watches new puppets and changes of `class` and of the attributes routes read
(`data-role`, `data-paired`…) on the puppet's ancestors. Its callback runs as a microtask after the change, before style and
paint, so the costume is in place from the first frame of the clip. A puppet whose ancestors have the same state as at the
last check is skipped, so reordering figures in the map layer costs nothing. While `KISRig.collecting` is set (paint bake),
every group stays in the DOM.

`onSetAttach(el)` and `onSetDetach(el)` let a skin keep style state of detached groups. Antyk uses them for tinting:
images outside the document get the finished tinted blob when they come back, not a grey one.

## Off-screen culling

On the map the engine listens to `kis-view` (`{ k, svg }`, sent by `core/app.js` after pan and zoom) and every 0.7 s.
A `.w` more than about 45 figure units outside the viewport gets `<ns>-off`. Pause its animations with
`.w.<ns>-off .<ns> g { animation-play-state: paused }` (in `baseCss`, or your own sheet). `onScan(g, { k, off })` runs
for every figure (Ateny bakes full-resolution parts for visible figures there). Pages under `/dev/` do not scan.

## Gait

`KISRig.gait(cfg)` builds walk keys from foot mechanics (heel strike, roll, push-off, swing on an arc). The planted foot
moves back at exactly the map speed, so feet do not slide.

```js
const G = KISRig.gait({
  bones,                                // the skin's skeleton (ankle, grip, torsoAt, shoulderN…)
  foot: { heel: 1.25, ball: 2.9, toe: 1.8 }, // foot geometry in u
  scale: { hero: 1.45, helper: 1.1 },   // figure.scale of the skin
  lateral: 34,                          // map units per field in screen x (default 34)
  pole: [6.5, -24], poleTilt: 2.6,      // optional: where the far hand holds a pole
});
const T = G.rd(G.cycle(stride, G.M.factor.helper, G.K.helper)); // loop time that matches the engine speed
const keys = G.keys({ T, stride, duty: 0.5, hipX: 0.9, hipY: -18.4, lean: 6, pose: (ph, s) => ({ handN: … }) });
```

`G.M` is `KISRig.motion()` at the time of the call (speed and factors from `window.KISMotion`). Members:
`keys(o)`, `foot(ph, o)`, `hand(sh, ua, fa, lenU, lenF)`, `shoulder(hipX, hipY, lean, side)`, `poleWrist(a, drop)`
(alias `flagWrist`), `cycle(stride, mul, k)`, `K`, `M`, `MAP_SPEED`, `FOOT`, `BONES`, and the helpers `rad, deg, TAU,
rd, lerp, smooth`. See `ateny/rig/clips/walk.js` and `carry.js` for full examples. `mapSpeed` (map px/s) overrides
the speed from `KISMotion.speed × lateral`; `foot.ankle` is used when `bones.ankle` is missing.

## Vector skins: passes, layers, skin bones

For skins that draw with SVG paths (Antyk, Naparstkowo). Everything here is optional; without it the markup and CSS
are exactly as before.

**Puppet order** (back to front) built by `R.puppet`:

```
<root> > hip > [ torsoB?, armF > uaF > faF > handF, thighF > shinF > footF, thighN > shinN > footN, skirt,
                 torso > ( torso part, head (+ hat), uaN > faN > handN, torsoF? ) ]
hand: slot tool<side>, hand part, slot tool<side>f, <g class="tool"> (cfg.toolSlot side only)
```

The names in this tree (`torsoB`, `armF`, `thighF`, `thighN`, `skirt`, `torso`, `head`, `uaN`, `torsoF`, `faN`,
`handN`, `toolN`, `toolNf`, `tool`, `part`, `hat`…) are what `before` / `after` of a skin bone refer to.

- **Two passes** (`cfg.passes: ['ol', 'fill']`). The whole bone hierarchy is built once per pass, each in
  `<g class="<ns>-<pass>">` (`np-ol`, then `np-fill`). Part functions get `ctx.pass` and draw the outline (`ol`) or
  the fill. Compiled rules select bones by class (`.<root> .<pfx>-<bone>`), so both copies move together; all
  outlines lie under all fills, so only the outline of the whole silhouette shows. Clip props, hand slots and the
  load slot are only in the last pass. Hide a pass with plain CSS (`.np-near .np-ol{display:none}`).
- **`layer: 'over'`** on a part: drawn after the bone's children (a cape shoulder over the near arm on `uaN`).
- **Torso layers** (part keys, side-less): `torsoB` is a back copy of the torso, first child of `hip`, inside a
  group with the same bone class `<pfx>-torso` (so it moves exactly like the torso: cloak, shield on the back);
  `torsoF` is drawn inside the torso after the near arm (pauldron). Emitted only when some set has the part. Role
  sets (`set:` of a clip) can replace them like any part (`<cls.base>-torsoB` is hidden).
- **Load slot** (`cfg.toolSlot: 'N'`): exactly one `<g class="tool">` at `grip` of that hand, after the hand part.
  `core/app.js` replaces its content with `figure.tool(key)` on every act change; `cfg.render.tool(o)` gives the
  first content.
- **Skin bones** (`cfg.extraBones`): each `{ id, parent, before | after, at, fmt, auto, channel, part, rest, tol,
  angles }`:

  | Field | Meaning |
  | --- | --- |
  | `id` | bone id → class `<pfx>-<id>`, keyframes `<ns>-<clip>-<id>` |
  | `parent` | a core bone (`root`, `hip`, `torso`, `head`, `uaN`, `faN`, `handN`, `uaF`…, `thighN`…) or another skin bone; default `hip` |
  | `before`, `after` | name of a sibling in the parent (see the tree above); neither = last child (still under the parent's `over` parts) |
  | `at` | `[x, y]` joint offset in the parent frame (a wrapping `translate`) |
  | `fmt` | `'rotate'` `[a]` (default), `'translate'` `[x, y]`, `'tr'` `[x, y, a]`, `'trs'` `[x, y, a, sx, sy]`, `'rs'` `[a, sx, sy]`, or a function `v → transform` (then give `rest`, `tol`, `angles`) |
  | `auto(pose, joints, info)` | values per sample. `pose` = sampled channels (incl. `lean`, `hip`, `hipa` and this bone's `channel`), `joints` = solved joints in root space, `info = { bones, S, clip, t, dur, inHip(pt) }` (`inHip` maps a root-space point to the hip frame). Return a number or an array; missing entries come from `rest` |
  | `channel` | clip key name (number or array) passed in `pose`; without `auto` it is the value itself |
  | `part` | part key (default `id`); looked up like any part (tier, then `base`, role sets) |
  | `rest`, `tol`, `angles` | value when nothing is given, simplification tolerance per dimension, angle dimensions for unwrap |

  A clip without the channel (and without `auto`) holds the bone in `rest` with `animation:none`, so it never
  inherits the idle animation. Example (Naparstkowo cape: anchor rides with the torso, angle 0.65·lean plus the
  clip's sway, hem never below 0.6 u above ground):

  ```js
  extraBones: [{
    id: 'cape', parent: 'hip', before: 'armF', at: bones.torsoAt, fmt: 'trs', channel: 'cape',
    auto: (p, j) => {
      const t = KISRig.rotv([0.3, -5.5], p.lean);           // anchor relative to the waist, turned with the torso
      const sy = Math.min(1, (-(j.waist[1] + t[1]) - 0.6) / 20.4);
      return [t[0], t[1], 0.65 * p.lean + (p.cape || 0), 1, sy];
    },
  }, { id: 'capeS', parent: 'torso', after: 'uaN', at: bones.shoulderN }]
  ```

- **Skin-built markup.** A skin may build its own markup instead of `R.puppet` / `R.render`: `R.compile()` needs only
  `bones`. Use the root class `R.root` (plus `R.rootClass`), bone groups `<g class="${R.cls.bone}<bone>">` with the
  joint offsets of `R.skeleton`, and props via `R.cls.prop`. Any number of groups may share a bone class.

## New skin, step by step

1. **Files.** Add a folder, e.g. `themes/antyk/rig/` with `rig.js` (the instance), `parts.js` (skeleton and vector
   parts) and `clips/*.js`. List them in the skin's `art` group in `themes/catalog.js`, after `art.js`.
   `core/rig.js` is already loaded by `core/boot.js` with the core files.
2. **Instance.**
   ```js
   const R = KISRig.create({
     ns: 'ak', scope: 'html[data-theme="antyk"]', theme: 'antyk', tag: 'AntykRig', baseCss: true,
     bones: () => window.AK_RIG.bones, parts: () => window.AK_RIG,
     pairs: [['spar-a', 'spar-b']],
     render: { layers: (o) => ({ banner: myBanner(o) }) },
   });
   window.AkRig = R;
   ```
   Pick a short `ns` that no other skin uses. With `scope` set, the rules do not apply when the skin is only a base
   (Ateny loads Antyk, but `<html data-theme>` is `ateny`).
3. **Skeleton and parts.** Measure the bone lengths on your drawing (same units as the map figure: feet at (0, 0),
   +y down). Draw each part in its bone frame. Fill the team colour from `ctx.team`.
4. **Clips.** Start with `idle` (`act: '*'`) and `walk` (from `KISRig.gait`), then one clip per act. Contact points of
   stations are in map pixels; divide by `scale.hero` or `scale.helper` (that is why some acts have hero and helper
   clips). Horizontal offsets are shared by all skins (CONTRACT §4); heights are per skin.
5. **Hook into the figure.** In `art.js`: `figure.render = (o) => R.render(o)`. Keep `tool`, `scale`, `tagLift`
   and the rest of the figure contract. The engine's `.fig` pose animations in `style.css` do not touch a puppet.
6. **Check** with the preview and the tests below.

## Preview and testing

- `public/dev/rig.html?theme=<key>` shows the puppet of any skin (default `ateny`). It picks the instance whose
  `cfg.theme` is the page's skin. Parameters: `clip=forge,archive`, `tier=modest|all`, `frames=8`, `t=0.35`,
  `ts=0,0.3`, `hero=0|1`, `v=0..3`, `seed`, `color=%23rrggbb`, `scale`, `cols`, `flip=1`, `flag=0`, `cellw`,
  `debug=1` (skeleton on top), `live=1` (not frozen), `label=0`, `tool=<toolKey>` (load slot), `where=1` (the
  figure gets the `data-*` attributes of the clip's `where` / `selector`, e.g. a `spar-a` pair clip),
  `figs=clip:tier:color:t:hero:v;…`. Hero and helper scale come from `THEME.figure.scale`, the `.w` kind classes
  from `R.kinds`; `.w` has `data-face`. Clips with `sync` get the frame delay on the preview only. The page sets
  `body[data-ready="1"]` when parts are baked and decoded (a skin without `<image>` does not wait).
- Contact sheet:
  ```
  NODE_PATH=/path/to/node_modules node tools/rig/contact.cjs --port 4777 --theme ateny --clip forge --tier all --out /tmp/forge.png
  ```
  `--chrome <path>` or `CHROME=<path>` picks the browser (default: Playwright's own). Other `--key value` options go
  to the preview URL. Console warnings (IK reach, loop jumps) go to stderr; console errors make the exit code 1.
- `node --test tools/rig/ik.test.mjs`: IK, unwrap, compile and poseAt checks, a vector-part instance with scope and
  prefix, the gait timing, and one test per vector-skin feature (passes, skin bones, layers, root classes, gait
  tempo and sync, unknown fields, face, `KISRig.active`). It loads `core/rig.js` and `ateny/rig/rig.js` in a `vm` with a fake document.

## Ateny

`themes/ateny/rig/` is a client of the engine (`ns: 'rig'`, `pfx: 'r'`, no scope, sheet `#at-rig-clips`), exposed as
`window.AtRig` (the instance plus `whenBaked()`, `partTag()`, and `banner`, `litter`, `legend` added by `flag.js`,
`litter.js`, `legend.js`). Ateny-only parts:

- `parts-data.js` (generated by `tools/rig/cut.py`) and `sets/*.js` (by `tools/rig/costume_*.py`): bitmap parts.
  `dye: true` parts are recoloured to the team colour in Web Workers (quarter resolution first, full resolution for
  visible figures after zoom). `dye: 'blue'` recolours only the blue pixels.
- Statuses: `poor` (rags, kept even in role costumes), `modest`, `rich`, `royal` (carried on a litter, `litter.js`).
- Role costumes: `smith` (forge), `boxer` (drill), `sailor` (harbor, sail).
- `flag.js`: the team banner (`AtRig.banner`), with the pole in the far hand while walking (grip `[6.5, -24]`, which is
  why `walk.js` passes `pole` to the gait) and planted behind the figure while working.
- `legend.js`: tiers, crops and stage props for the figure legend.
- `rig.css`: fixed rules (bone origins, hidden props, culling, the boat wave in `act-sail`).
- `window.AtGait` is `KISRig.gait(…)` with Ateny's foot and pole.
