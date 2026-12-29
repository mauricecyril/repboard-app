# Assets and where they come from

Everything the app needs is in this repository. Nothing loads from the internet while it runs, except product lookups by barcode and links you open yourself.

The project itself is under [GPL 3 with an additional permission](../LICENSE-EXCEPTION.md). Full texts are in the [third-party notices](../THIRD-PARTY-NOTICES.md).

| Asset | File | Source | Terms |
| --- | --- | --- | --- |
| Coach bodies | `src/coach/body-data.ts` | [MakeHuman](http://www.makehumancommunity.org/) base mesh and shapes, through `scripts/build-figures.py` | CC0 |
| Classic bodies | `src/coach/` | Built from curves in this project | GPL 3, this project |
| Hair, clothes, equipment, machines | `src/coach/` | Drawn in code | GPL 3, this project |
| Moves and their versions | `src/data/` | Written as poses for this project | GPL 3, this project |
| Foods | `src/data/foods.txt` | USDA National Nutrient Database SR28, through `scripts/build-foods.py` | Public domain |
| Products by barcode | Looked up online | [Open Food Facts](https://world.openfoodfacts.org) | Open Database License |
| Font | `@fontsource-variable/archivo`, `roku/fonts` | [Archivo](https://github.com/Omnibus-Type/Archivo) | SIL Open Font License 1.1 |
| Buzzers, countdowns, music | `src/engine/audio.ts`, `src/engine/music.ts` | Played by the app from rules, no recordings | GPL 3, this project |
| Roku sounds and rings | `roku/sounds`, `roku/images` | Made for this project | GPL 3, this project |
| Icons | `src/ui/icons.tsx`, `public/icon.png` | Drawn for this project | GPL 3, this project |

Main libraries: [three.js](https://threejs.org), [Preact](https://preactjs.com), [Vite](https://vite.dev), [Electron](https://www.electronjs.org) (all MIT), [Java-WebSocket](https://github.com/TooTallNate/Java-WebSocket) (MIT), AndroidX and the Google Cast SDK. Bowflex, NÜOBELL, Marcy, Spotify and other names belong to their owners and only describe what the app works with.

## Make them again

- **Bodies:** follow the note at the top of `scripts/build-figures.py`, then `npm run body`.
- **Foods:** follow the note at the top of `scripts/build-foods.py`.
- **The list of moves:** `npm run moves`.
- **Versions to leave out:** `npx vite-node scripts/check-versions.ts -- --fresh`.
