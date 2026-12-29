# Backup format

A backup is one UTF-8 JSON file. Any tool can read it, and every version of Repboard reads files from the versions before it. Fields that Repboard does not know are kept when they sit inside a record and ignored elsewhere.

```json
{
  "format": "repboard-backup",
  "version": 2,
  "app": "1.13.0",
  "exported": "2026-12-29T15:00:00.000Z",
  "kind": "full",
  "profiles": [ { "name": "Sam", "ids": ["k3v9…"], "named": 0, "active": true, "data": { }, "stamps": { } } ],
  "sounds": [ ]
}
```

| Field | Meaning |
| --- | --- |
| `kind` | `full`, or `settings` for a file without workouts, measurements, sore spots, body, illness and food settings or health links |
| `profiles[].ids` | Names the same person on every device, so **Combine** knows who is who |
| `profiles[].named` | When the name last changed, in milliseconds since 1970 |
| `profiles[].active` | Was in use when the backup was made |
| `profiles[].stamps` | When each item last changed, in milliseconds since 1970. When two copies are combined, the newer change wins |
| `sounds` | Recordings as WAV in base64 |

## `data`

| Field | Meaning |
| --- | --- |
| `settings` | Equipment and options. `gear` holds the equipment, `looks` the coaches, `pro` the [advanced settings](advanced.md), `able` the [body settings](adaptive.md) and `ill` illness mode, `eat` [food tracking](food.md) |
| `history` | Finished workouts. `at` is the finish time in UTC, `minutes` the length, `effort` how it felt, `notes` your notes, `heart` the heart rate summary, `ill` whether you were `ill` or getting `back`. `log` lists each move by `id` with its `sets`, where `r` is reps, `s` seconds, `v` weight and `u` the unit (`lb` when missing) |
| `body` | Weigh-ins. `kg`, with optional `fat`, `water` and `muscle` in percent, `lean` and `bone` in kilograms, `visc` and `ohm`. `x` holds other measurements by the short names in `src/engine/metrics.ts`, and `odd` the types you made yourself, with `id`, name `n`, unit `u` and value `v` |
| `plan`, `plans` | The current plan and earlier ones. `skip` lists skipped days and `why` the reasons |
| `booked` | Workouts booked on a day, with `skip` and `why` |
| `sizes` | Tape measurements. `d` is the day and `c` holds centimeters by spot, with the names in `src/engine/sizes.ts`. Your own spots start with `o:` |
| `food` | What you ate. `d` is the day, `m` the meal from 0 for breakfast to 3 for snacks, `n` the name, `k` calories, `p`, `c`, `f` and `b` grams of protein, carbs, fat and fiber, `g` the amount in grams, `src` where it came from |
| `foods` | Foods you saved, for 100 g, with a serving `s` of `g` grams |
| `customs` | Workouts you built |
| `saved`, `extra`, `goals` | The working weight, added reps and targets for each move, by move id |
| `streak` | Good or short sessions in a row for each move |

Dates without a time are `YYYY-MM-DD`. Move ids are listed in `src/data/exercises.ts` and do not change between versions.

## Version 1

Files from version 1.7 and earlier hold one profile: `profile` is the name and `data` the record. Repboard still reads them.

## Checks

Repboard checks every value when it reads a file. A broken value gives way to the usual one, and the rest of the file is still used. A file that is not a Repboard backup changes nothing.
