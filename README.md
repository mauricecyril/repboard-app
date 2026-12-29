# Repboard

> [!WARNING]
> **Use at your own risk.** This project was made with AI-assisted coding. It is **unsupported** and comes with **no warranty** of any kind. It is not medical advice. Read the [disclaimer](DISCLAIMER.md) before you use it or build on it.

A workout app for phones, tablets, Google TV, Chromecast, Roku, Windows, Mac and Linux. An animated 3D coach shows every move while full-screen colors, a countdown, a rep bar and a buzzer run the class. Everyone in the room can see their heart rate.

| On the TV, with heart rates | Rest and what's next |
| --- | --- |
| ![A lift on TV with a heart rate ring for four people](docs/screens/tv-heart.png) | ![The rest screen on TV](docs/screens/tv-rest.png) |
| ![An interval class on TV](docs/screens/tv-hiit.png) | ![The TV home screen](docs/screens/tv-home.png) |
| ![A lift with its rep bar](docs/screens/tv-work.png) | ![The journal on TV](docs/screens/tv-journal.png) |

| Build | Lift | Rest | Heart rate |
| --- | --- | --- | --- |
| ![Choosing a workout](docs/screens/phone-workout.png) | ![Counting reps](docs/screens/phone-lift.png) | ![Resting](docs/screens/phone-rest.png) | ![A heart rate ring on the phone](docs/screens/phone-heart.png) |

| Journal | A plan of any length | Progress | Moves |
| --- | --- | --- | --- |
| ![Planned, done, skipped and extra days](docs/screens/phone-journal.png) | ![Choosing a plan's length](docs/screens/phone-plan.png) | ![Progress](docs/screens/phone-progress.png) | ![The move library](docs/screens/phone-moves.png) |

| Equipment | Adding weights | Drawing styles | Heart rate sensors |
| --- | --- | --- | --- |
| ![Equipment settings](docs/screens/phone-weights.png) | ![Choosing weights to add](docs/screens/phone-add.png) | ![Ten drawing styles](docs/screens/phone-styles.png) | ![Pairing a sensor for each person](docs/screens/phone-sensors.png) |

| Versions of a move | Body measurements | A workout as a PDF | Boxing |
| --- | --- | --- | --- |
| ![Easier, different and harder versions of a goblet squat](docs/screens/phone-versions.png) | ![Tape measurements over time](docs/screens/phone-sizes.png) | <img src="docs/screens/pdf.png" alt="A page with pictures and tips for each move" width="100%"> | ![Boxing equipment](docs/screens/phone-boxing.png) |

| Summary | What to do next time | Sore spots | Your sounds |
| --- | --- | --- | --- |
| ![A summary with charts and suggestions](docs/screens/phone-summary.png) | ![Suggested weights after a workout](docs/screens/phone-next.png) | ![Marking a sore knee](docs/screens/phone-sore.png) | ![Choosing sounds](docs/screens/phone-sounds.png) |

| Lifting to a tempo | Building your own workout | Sets, reps and tempo for one move | Easy moves with weights |
| --- | --- | --- | --- |
| ![Lowering for three seconds, with a pace ring and bar](docs/screens/phone-tempo.png) | ![A custom workout with a drop set](docs/screens/phone-custom.png) | ![Editing one move](docs/screens/phone-custom-move.png) | ![A warm-up move with light weights](docs/screens/phone-warm.png) |

| On a Roku | Muscle in each arm and leg | After a workout |
| --- | --- | --- |
| ![A lift in the Roku channel, taken in a Roku simulator](docs/screens/roku.png) | <img src="docs/screens/phone-body.png" alt="Body composition page" width="260"> | <img src="docs/screens/phone-recap.png" alt="Trained muscles lit up on a 3D body" width="260"> |

| Ready-made coaches | The drawing styles |
| --- | --- |
| ![Ten women and five men](docs/screens/looks.png) | ![The same moves in every drawing style](docs/screens/styles.png) |

| On a tablet |
| --- |
| ![An interval class on a tablet](docs/screens/tablet.png) |

| On a computer |
| --- |
| ![Repboard in a desktop window](docs/screens/desktop.png) |

The workouts, names and heart rates in these screens are sample data.

## What it does

- **Workouts to order.** HIIT, strength, time under tension, cardio, lean out, abs, mobility and recovery, from 5 to 180 minutes, for the whole body or the parts you pick.
- **Custom workouts.** Build your own from blocks: rounds, reps for each set, rests, weights, tempo, drop sets and rest-pause.
- **A pace for every rep.** A bar or circle to follow, with your own seconds for lowering, pausing and lifting.
- **[674 animated moves](docs/moves.md)**, plus over 3,500 easier, harder and different versions, with the working muscles lit up, three cues each, and swaps for anything you dislike.
- **Your coach, your look.** Fifteen ready-made people or one you make yourself, in ten drawing styles from studio and realistic to comic book, watercolor, pencil, ink and wireframe.
- **A different move at any time.** One tap during a set swaps in another move for the same muscles.
- **Your equipment.** Adjustable block dumbbells, any adjustable dumbbells you set up yourself, fixed dumbbells and kettlebells, barbells, racks and their attachments, home gyms, commercial gym machines, cardio machines, punching bags, bars, rings, balls, bands, steps and plain bodyweight.
- **Gets harder as you get stronger.** Suggests the next weight or reps for each lift from your log.
- **Weekly, monthly and custom summaries** with charts, trends, personal bests and coaching suggestions.
- **Body composition.** Reads about 60 measurements from openScale, with muscle, fat and impedance for each arm, leg and the trunk, and checks whether they follow your training.
- **Plans, a journal and reminders,** from one week to five years.
- **Food tracking, if you want it.** Calories and macros in the journal, with about 4,800 foods built in, and meals from MyFitnessPal on Android.
- **Works with other apps.** Health Connect, openScale, and files to and from Strong, Hevy, OpenTracks and more.
- **For your body.** Pregnancy, injury, disability and limb loss, with workouts and a coach that match, and an easier mode for when you are ill.
- **Sore spots.** Goes around 18 places, from neck to feet.
- **On Google TV, Roku or a computer,** with the phone as the remote and live heart rate rings for up to eight people.
- **Full backups in an open format,** made on one device and restored on any other, and copies kept on the device by themselves.
- **Advanced settings** for people who want to dial everything in.
- **Your devices stay in step** over your own Wi-Fi, encrypted, with no account.

[Everything it does](docs/features.md), on one page.

## Guides

| Guide | Covers |
| --- | --- |
| [Install](docs/install.md) | Android phones and tablets, Google TV, Windows, Mac, Linux, watch and browser |
| [Host it yourself](docs/selfhost.md) | A browser version for your own server, with Docker or any web server |
| [User guide](docs/guide.md) | Building and doing workouts, progression, plans, reminders, sore spots, sounds |
| [Your body](docs/adaptive.md) | Pregnancy, injury, disability, illness, skipped days and recovery, with sources |
| [Food tracking](docs/food.md) | Calories, macros, targets and MyFitnessPal |
| [Tempo and custom workouts](docs/custom.md) | The pace bar, time under tension and building your own workouts |
| [Equipment](docs/equipment.md) | Weights, racks, attachments and everything else you can add |
| [On the TV](docs/tv.md) | Google TV, phone as remote, a computer as the TV, older Chromecasts |
| [Roku](docs/roku.md) | Adding the channel to a Roku TV or player |
| [Heart rate](docs/heart-rate.md) | Watches, straps, ANT+, PineTime and the Pixel Watch app |
| [Scales and health apps](docs/scales.md) | openScale, Health Connect and other apps |
| [Summaries](docs/summaries.md) | Every chart and suggestion, and how body composition is compared with training |
| [Sync](docs/sync.md) | Pairing devices, what syncs and what happens when both changed |
| [Your coach](docs/coach.md) | People, looks, hair and drawing styles |
| [Advanced settings](docs/advanced.md) | Progression, zones, camera, moves to leave out, settings as text |
| [Your data](docs/data.md) | Privacy, exports, backups and copies |
| [Backup format](docs/backup-format.md) | Every field, for people who want to read or write the file |
| [Every move](docs/moves.md) | All 674 moves, what they work and what they need |
| [Training rules](docs/training.md) | The research behind workouts, plans and suggestions |
| [Build from source](docs/build.md) | Every platform, with your own signing key |
| [Assets](docs/assets.md) | Where every body, font, food and sound comes from, and its terms |
| [Developer guide](docs/develop.md) | Building, code layout, adding moves, the TV link, sync and releases |

## Build it

You need Node 22. The [build guide](docs/build.md) covers every platform, step by step, and how to make your own signing key.

```sh
npm ci && npm test && npm run build                            # web app in dist/
(cd android && ./gradlew assembleRelease)                      # phone, TV and watch, needs the Android SDK
(cd desktop && npm ci && npm run linux && npm run win)         # computers, and npm run mac
npm run roku                                                   # Roku channel, dist-roku/repboard-roku.zip
```

| Folder | What is in it |
| --- | --- |
| `src` | The app that every platform shares: `coach` draws people and equipment, `data` holds moves and foods, `engine` builds workouts, `ui` is the screens, `tv` is the phone and TV link |
| `android`, `desktop`, `ios`, `roku` | A thin shell or channel for each platform |
| `scripts` | Makes the bodies, food table, move list and camera angles again from their sources |
| `tests` | Automatic tests |
| `docs` | Guides for users and developers |

## Good to know

- The Windows and Mac files are not signed with a paid certificate, so both systems show a warning the first time.

## Safety and no warranty

Exercise can cause injury. Repboard gives general fitness information, not medical advice, and it cannot see you move. Use caution, choose loads and moves you can control, and stop if something hurts. Talk to a doctor, midwife or physiotherapist first if you are pregnant or gave birth recently, have an injury, a disability, limited movement or a health condition, or are new to hard exercise.

Repboard is provided as it is, without warranty of any kind, stated or implied. You use it at your own risk. The full text is in the app under **Settings, Safety and no warranty**.

## License

Repboard is free software under the [GNU General Public License, version 3](LICENSE), with an [additional permission](LICENSE-EXCEPTION.md) for Google's Cast library and the ANT+ library, which are not free software. See the [third-party notices](THIRD-PARTY-NOTICES.md).

## Credits

The coaches are built from [MakeHuman](http://www.makehumancommunity.org/) base data, which is in the public domain (CC0). The food list comes from the USDA National Nutrient Database, also in the public domain. Barcode lookups use [Open Food Facts](https://world.openfoodfacts.org), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
