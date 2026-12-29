# Your data

Everything stays on your device. Repboard has no account, no server, no ads and no tracking.

## What leaves the device

| When | What | Where |
| --- | --- | --- |
| You send a workout to a TV | The workout, last results for its moves, heart rates, your sounds | The TV, over your Wi-Fi |
| You turn on sync | What [Sync](sync.md) lists | Your paired devices, encrypted |
| You turn on saving to Health Connect | Finished workouts, and weigh-ins or food if you choose | Health Connect on the phone |
| You look up a barcode | The barcode, nothing else | Open Food Facts |
| You export | The file you chose | Where you save it |

Android's own backup may also keep a copy in your Google account, if you use it.

## Export

Under **Settings, Your data**:

| File | Format | Contents |
| --- | --- | --- |
| Workout sets | CSV | One row per set: date, workout, move, reps or seconds, weight, unit |
| Journal | CSV | Planned, done, moved, skipped and extra days, with skip reasons, notes and heart rate |
| Weigh-ins | CSV | Weigh-ins in kilograms and pounds, with a column for [every measurement](scales.md#openscale) they hold |
| Body measurements | CSV | Tape measurements by day and spot, in centimeters and inches |
| Food diary | CSV | Every food by day and meal, with calories, protein, carbs, fat and fiber |
| For strength apps | CSV | Your sets in the layout of the Strong app, which Hevy and others read |
| For sport apps | TCX | Workouts with minutes, calories and heart rate |
| Calendar | iCalendar | Planned and finished workouts for any calendar app |
| This profile | JSON | One profile and your sounds |

A summary can also be saved as a web page. See [Summaries](summaries.md).

## Other apps

Under **Bring in data from another app**, choose a file. Repboard works out what it holds. Nothing is added twice.

| What | Format | From |
| --- | --- | --- |
| Strength logs | CSV with date, exercise and reps columns | [Strong](https://www.strong.app), [Hevy](https://www.hevyapp.com), FitNotes and others with similar columns |
| Runs, rides and walks | GPX or TCX | [OpenTracks](https://github.com/OpenTracksApp/OpenTracks), Gadgetbridge, Garmin, Strava and most trackers |
| Food diaries | CSV with date and calories columns | Any food app that exports one |
| Weigh-ins | CSV with date and weight columns | [openScale](scales.md#a-file-from-any-scale-app) and other scale apps |

Exercises are matched by name. One with no match here is kept in the workout's notes. Apps change their files now and then, so check a few entries after the first import.

An app's own backup, such as a database file, cannot be read. On Android, [Health Connect](scales.md#health-connect) shares with many apps without files.

## Back up and restore

**Back up everything** saves one JSON file with every profile, all settings, the whole history, plans, custom workouts, measurements and your sounds. It works the same on Android, Google TV, Windows, Mac, Linux and in a browser, so a backup from one opens on any other. Newer versions read backups from older ones.

**Restore a backup** first shows what the file holds, then asks what to do:

- **Combine** adds what is missing to the same people here. When both have changed something, the newer change wins. Nothing is doubled.
- **Add as new** makes new profiles and leaves yours alone.
- **Replace** leaves only what the backup holds. Repboard keeps a copy of what was here first.

**Settings only** takes the equipment and options from a file and leaves your workouts alone.

**Copies on this device** are made by themselves, once a day unless you change it under [Advanced](advanced.md). They help after a mistake, but not after losing the device, so also keep a backup somewhere else.

Backups do not hold the pairing keys for [sync](sync.md), and they are not encrypted. Keep them where you keep other private files.

## The backup file

Plain JSON that other tools can read. [Backup format](backup-format.md) lists every field.
