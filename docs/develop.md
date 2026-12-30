# Developer guide

This project was made with AI-assisted coding. It is unsupported, has no warranty, and you use it at your own risk. See the [disclaimer](../DISCLAIMER.md).

## Run it

```sh
npm install
npm run dev          # ?tvapp=1 shows the TV layout, ?tv=1 the receiver
npm test
npm run typecheck
npm run build        # web app in dist/
```

To build the Android, desktop, iPhone and Roku apps, and to make your own signing key, see [Build from source](build.md). [Assets](assets.md) lists where every file that is not code comes from.

## Layout

| Path | Contents |
| --- | --- |
| `src/coach` | Skeleton, inverse kinematics, body mesh, equipment, renderer |
| `src/data` | The exercise library, authored as poses |
| `src/engine` | Logic without a screen: generator, weights, player clock, plans, log, journal, summaries, sync, sounds |
| `src/tv` | Phone-to-TV link and message checks |
| `src/store.ts` | Profiles and settings in local storage |
| `src/sync.ts`, `src/alerts.ts`, `src/pulse.ts`, `src/health.ts` | Sync, reminders, heart rate, scales |
| `src/ui` | Screens, in Preact |
| `android/app`, `android/watch` | Kotlin apps for phone and TV, and for Wear OS |
| `ios` | Swift app for iPhone and iPad, new and not yet tested on a device |
| `desktop` | Electron app for Windows, Mac and Linux |
| `roku` | Channel for Roku, in BrightScript |
| `scripts` | Building the figures, pose checks, the move list |
| `tests` | Vitest |

One web app does the work everywhere. Each shell exposes a small object, `window.RepNative`, for what a page cannot do. Its interface is `Native` in `src/tv/link.ts`. Android implements it in `Bridge.kt` and the desktop in `preload.cjs` and `main.cjs`. A missing method means the feature is hidden.

## How a workout is made

`generate()` in `src/engine/generate.ts` is a pure function of a `Request`, which includes a seed. The same request gives the same workout, so tests and plans can rely on it.

1. The main work is built first, by format.
2. Moves are drawn at random with weights: recent moves, repeats and the same muscle twice in a row are held back.
3. `can()` drops anything that does not suit the level, equipment, no-jumping option or sore joints.
4. `chooseWeight()` finds the nearest load you own.
5. The warm-up and cool-down take up the leftover seconds, so the total is exact.

## The coach

`scripts/build-figures.py` makes the bodies from MakeHuman's public-domain (CC0) data and writes `src/coach/body-data.ts`. `src/coach/hair.ts` grows the hair, and `src/coach/model.ts` dresses the figure and holds the drawing styles, which are short pieces of shader code in `DRAWN`. A figure travels to a TV as one line of text, written and read in `src/coach/figure.ts`, so unknown values fall back to safe ones. The figures from version 1.7 live on in `classic.ts`.

## Add a move

1. Add an `x(...)` entry to `src/data/exercises.ts`: id, name, pattern, muscles, helpers, tags, options, poses, three cues.
2. Look at it in `scripts/pose-sheet.html` and run `scripts/check-poses.ts`, which lists hands and feet that cannot reach.
   The coach moves hands and arms out of the body by itself (`src/coach/guard.ts`). `scripts/check-hands.ts` lists the moves where that is not enough, and `scripts/check-smooth.ts` the ones where it makes an arm jump. Change the pose in both cases.
3. Rate it in `src/engine/joints.ts` if it loads a place that its pattern and muscles do not already show.
4. Run `npm test` and `npm run moves`, which rewrites [moves.md](moves.md).

## Versions of a move

`src/data/versions.ts` makes the easier, harder and different versions from each move's poses, so a new move gets them without extra work. A version is an ordinary `Exercise` with the id `move~kind`, `of` for the move it comes from and `way` for easier, other or harder. Its poses are worked out when they are first shown.

1. To add a kind, add an entry to `KINDS_OF`: which moves it suits, its name and cue, and how it changes the poses, reps or weight.
2. Run `npx vite-node scripts/check-versions.ts -- --fresh`. It looks for limbs that cannot reach and bodies below the floor, and writes the ones to leave out to `src/data/versions-skip.ts`.
3. Look at a few in the pose sheet, then run `npm test`.

Saved data holds version ids, so keep a kind's id once it is released.

## Printing

`src/engine/sheet.ts` lays pages out as plain shapes, which the screen draws as SVG and `src/engine/pdf.ts` writes as a PDF. Neither needs a browser, so tests cover both. `src/coach/shots.ts` takes the pictures.

## TV link

The TV announces `_repboard._tcp` by mDNS and listens on a WebSocket. Browsers send an `Origin` header and are refused. Messages are JSON, defined in `src/tv/protocol.ts`. The TV rebuilds every workout field by field before showing it, because anything on the network can reach it. It never receives your history.

## Roku

Roku has no browser and cannot draw the 3D coach, so `roku/` is a separate channel. The phone app and the desktop app look for Rokus with SSDP (`roku:ecp`), open the channel with a request to port 8060, and connect to it on TCP port 8765. Messages are the same JSON, one per line. `src/tv/roku.ts` works out every word, number and color, and draws each move as 6 to 16 pictures when the channel asks for them. The channel keeps the clock.

`npm run roku` packs `dist-roku/repboard-roku.zip`. To check the code, run `npx bsc --project roku/bsconfig.json` with [BrighterScript](https://github.com/rokucommunity/brighterscript). The [brs-cli simulator](https://github.com/lvcabral/brs-engine) runs the zip on a computer.

## Food

`scripts/build-foods.py` packs the USDA tables into `src/data/foods.txt`, which loads only when someone searches. `src/engine/food.ts` holds targets, workout energy, search and the diary file reader. `src/engine/bring.ts` reads and writes other apps' files.

## Sync

Every device announces `_repsync._tcp`, with a name that ends in `~` and its id, and both listens and connects. The shells only carry text. `src/engine/secure.ts` does the rest:

- **Pairing:** a P-256 key exchange. The starting side first commits to its key with a SHA-256 hash, then both reveal keys and random values, and both screens show six digits made from all of them. Someone in the middle gets one guess in a million, and a wrong one shows.
- **Talking:** each connection derives a new AES-256-GCM key from the pairing key and two random values. Every message is bound to its sender and position, so it cannot be changed, repeated or reordered.

`src/engine/merge.ts` joins two copies. Each item, such as one workout or one setting, has the time of its last change. The newer one wins, and a deleted item keeps its time so it stays deleted. Merging gives the same result in either order, so any number of devices settle on the same record. The pairing keys are kept in the app's local storage.

## Release

1. Raise the version in `package.json`, `desktop/package.json` and `android/app/build.gradle.kts` (`versionCode` too) and `roku/manifest`.
2. Run the tests, then build all four as above.
3. Release builds use the key named in `android/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`), which is not in the repository. Without it they use the debug key, and Android refuses to install one over the other. Keep the key safe: without it, no update can replace an installed app.

## Camera angles

`scripts/check-views.mjs` draws every move, counts how much of each arm and leg can be seen, and turns the camera as little as it must until all four show. The results are in `src/data/turns.ts`. Run it after adding moves that the coach does side on.

## Reuse and extend

The parts are kept apart so that you can take one without the others.

| To add or reuse | Start at | Notes |
| --- | --- | --- |
| A move | `src/data/exercises.ts`, and `machines.ts`, `cardio.ts`, `boxing.ts` | See [Add a move](#add-a-move) |
| A kind of version | `src/data/versions.ts` | See [Versions](#versions-of-a-move) |
| Equipment | `Gear` in `src/engine/weights.ts`, a switch in `src/ui/gear.tsx`, a model in `src/coach/rigs.ts` or `machines.ts` | `rigOk` in `generate.ts` decides what it allows |
| A workout type or format | `FOCUS` and `FORMATS` in `src/engine/generate.ts` | A format returns blocks and segments, and the rest of the app follows |
| A drawing style | `STYLES` in `src/coach/figure.ts`, shaders in `src/coach/model.ts` | Every style works with every move, because all share one skeleton |
| A music style | A row in `GROOVES` in `src/engine/grooves.ts`, its name in `GENRES` and its group in `FAMILIES` in `src/engine/music.ts` | Drums, bass, chords and lead are written as step patterns, so a new style needs no code. A new instrument goes in `Band.play` |
| A setting | `Settings` in `src/store.ts`, its starting value in `fresh()`, its check in `src/engine/tidy.ts` | Old records and backups get the starting value by themselves |
| Saved data | `State` in `src/store.ts`, `LISTS` in `src/engine/merge.ts`, [backup format](backup-format.md) | Merging and sync need a name for each item |
| A device feature | `Native` in `src/tv/link.ts`, then `Bridge.kt`, `Bridge.swift` or `preload.cjs` and `main.cjs` | Mark it optional, so shells without it keep working |
| Another app's file | `src/engine/bring.ts` to read, `src/engine/export.ts` to write | |

**Only the coach:** `new Stage(canvas, { figure })`, then `setExercise(BY_ID['goblet-squat'])` and `draw(seconds)`. It needs `src/coach`, `src/data` and `src/engine/able.ts`.

**Only the workouts:** `generate(request)` returns plain data and runs in Node, as the tests show.

## Rules that keep it working

- **Same request, same workout.** The generator takes its randomness from the seed. Never call `Math.random()` in it.
- **Never trust what comes in.** Files, the network and older records go through `tidy.ts`, `readToTv()` and the `read…()` functions, which rebuild each value.
- **Keep ids.** Moves, versions and settings are saved by id. A renamed id loses people's history.
- **Safety first.** A new move must pass `able.ts` and `joints.ts`, so that it stays away from people it could hurt. `tests/` has checks for both.
- **The TV keeps the time** during a session, and the phone follows it.
- **Nothing personal in the code.** Tests and pictures use made-up people and [documentation addresses](https://www.rfc-editor.org/rfc/rfc5737).
