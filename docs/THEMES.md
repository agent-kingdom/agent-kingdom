# Themes — How They Work and How to Create Your Own

> 🇵🇱 **Wersja polska:** [`THEMES.pl.md`](THEMES.pl.md) · **Architecture:** [`ARCHITECTURE.md`](ARCHITECTURE.md) · **Topics panel:** [`TOPICS.md`](TOPICS.md)

The map engine (`public/core/`) is shared. A theme (`public/themes/<key>/`) replaces terrain aesthetics, buildings, character sprites, colors, and vocabulary.

## Included themes

| Key | Look | Base | Figures |
| --- | --- | --- | --- |
| [`antyk`](../public/themes/antyk/README.md) | Sparta, a city-state in the spirit of Settlers/Anno; the default theme | — | vector SVG warriors |
| [`naparstkowo`](../public/themes/naparstkowo/README.md) | gnomes in brass thimbles on the floor of a designer's room, watercolour | — (standalone) | vector SVG gnomes; the room background uses painted/photographic `.webp` images |
| `ateny` | Periclean Athens: citizens in chitons, triremes, the Acropolis | `antyk` | a jointed painted puppet with IK (`public/themes/ateny/rig/`, `.webp` parts) |

Each theme stays separate and follows the same file contract ([`CONTRACT.md`](../public/themes/CONTRACT.md)); a derived theme (`base`) only replaces what differs. How figures move, work and show states (rigs, clips, poses): [`RIG.md`](RIG.md).

## 1. Shared Elements (Consistent Across All Themes)

- **50×50 grid** and isometric projection (`Art.iso(gx, gy, h)` — each tile is a 64×32 px diamond).
- **10 workstations** on fixed parcels surrounding the central agora:
  `palace` (decisions), `archive` (reading/search), `treasury` (databases), `forge` (code), `scribe` (documentation/writing), `painter` (graphics/UI), `drill` (testing), `camp` (resting/idle), `harbor` (deployments/git), `boats` (web/browser).
- **7 build site types** located on the outer ring (8×8 plots):
  `fort` (feature), `catapult` (bug/code), `trireme` (ship), `statue` (design), `theater` (content), `temple` (research), `stoa` (data).
- **Work in plain sight:** Agents always stand on the open yard **in front of** buildings (at designated `spots`), never inside.

## 2. Creating a Custom Theme in 5 Steps

The easiest way is to inherit from an existing theme (`base: 'antyk'`) and override elements progressively:

1. **Create folder** `public/themes/my-theme/` and a `theme.js` file:
   ```js
   KISThemes.register('my-theme', {
     words: {
       hero: ['kapitan', 'kapitanowie', 'kapitanów', 'kapitanów'],
       helper: ['marynarz', 'marynarze', 'marynarzy', 'marynarzy'],
       page: { title: 'Moja Kraina', tagline: 'Załoga przy pracy' },
       places: { forge: ['Stocznia', 'pisanie kodu'], palace: ['Mostek', 'decyzje'] },
     },
     wordsEn: {
       hero: ['captain', 'captains', 'captains', 'captains'],
       helper: ['sailor', 'sailors', 'sailors', 'sailors'],
       page: { title: 'My Realm', tagline: 'Crew at work' },
       places: { forge: ['Shipyard', 'writing code'], palace: ['Bridge', 'decisions'] },
     },
   });
   ```
2. **Register the theme** in [`public/themes/catalog.js`](../public/themes/catalog.js):
   ```js
   KISThemes.register('my-theme', {
     label: 'Moja Skórka',
     labelEn: 'My Theme',
     short: 'Moja',
     base: 'antyk', // inherits missing artwork and animations from Sparta (antyk)
     files: {
       css: ['themes/my-theme/theme.css'],
       theme: ['themes/my-theme/theme.js'],
     },
   });
   ```
3. **Override selected file groups** in `files` (all optional when `base` is specified):
   - `css` — Colors for the bar, panels, and borders: only variables from the "page palette" in `style.css` (`html[data-theme="my-theme"] { --hud-top: …; --crimson: …; }`),
   - `art` — Characters (`Art.warrior`), tool props (`Art.TOOLS`), central monument (`Art.monument`),
   - `places` — Custom workstation drawings (`window.Places.forge = { ... }`),
   - `structures` — Custom construction plot artwork (`window.Structures.fort = { ... }`),
   - `textures` and `look` — Ground surface textures and tile colors.
4. **Test using dev preview pages:**
   - `http://localhost:4777/?theme=my-theme&demo` — Full map in Demo mode,
   - `http://localhost:4777/dev/gallery.html?theme=my-theme` — Gallery of all workstations,
   - `http://localhost:4777/dev/structures.html?theme=my-theme` — Construction site plots,
   - `http://localhost:4777/dev/poses.html?theme=my-theme` — Character poses and animations.
5. **Enable the theme** in the **⚙ Settings** panel (or in `config.json` → `themes`).

## 3. Colour schemes (colour variants of one theme)

A colour scheme changes the colours of the top bar, plates, panels and Chronicle; the map stays the same. The user picks it in **⚙ Settings → colour scheme**. The change applies at once and is remembered in the browser, separately for each theme. Antyk and Ateny offer: Original, High contrast, Olive grove, Light limestone, Night.

A new colour scheme takes two steps:

1. A variable block in [`public/themes/antyk/palettes.css`](../public/themes/antyk/palettes.css) (no rules of its own, only the variables that differ):
   ```css
   html[data-palette="sea"]:is([data-theme="antyk"], [data-theme-base~="antyk"]) {
     --hud-top: #1b2f45; --hud-bot: #14243a; --crimson: #1f4e79; --parch-1: #fcf9f1;
   }
   ```
2. An entry in the Antyk theme's `palettes` in `catalog.js`: `{ key: 'sea', label: 'Morze', labelEn: 'Sea', swatch: ['#1b2f45', '#fcf9f1', '#1f4e79', '#a3201b'] }`.

The variables and their roles: the `:root` block at the top of [`public/style.css`](../public/style.css) and [`CONTRACT.md` §7.1](../public/themes/CONTRACT.md).
