# Scales and health apps

These connect from the Android app, under **Settings, Scales and health apps**.

## openScale

[openScale](https://github.com/oliexdev/openScale) is a free app that reads many Bluetooth scales. With version 3.1.3 or newer, tap **Connect openScale** and pick which user is you.

Repboard reads every measurement openScale holds, as far as your scale takes them, including those of the fork for the BFS2105 scale:

| Group | Measurements |
| --- | --- |
| Whole body | Weight, body fat, muscle, total muscle, lean body mass, bone, protein, visceral and subcutaneous fat, BMI, skeletal muscle index, body score, standard weight |
| Water and cells | Water, water outside and inside cells, body cell mass, hydration shift |
| Energy and age | Resting energy from openScale and from the scale, energy used a day, calories eaten, metabolic age, heart rate |
| Impedance | High and low frequency, and trunk, each arm and each leg at 20 and 100 kHz |
| Arms, legs and trunk | Fat and muscle, in percent of the usual amount |
| Tape and calipers | Waist, hips, chest, thigh, biceps, neck, waist to hip, waist to height, three skinfolds and the body fat from them |
| Your own | Any number type that you added in openScale |

Comments and photos stay in openScale.

## Health Connect

On Android 9 or newer, Repboard reads weight, body fat, lean mass, body water, bone and heart rate, and saves finished workouts. [Google Health](https://support.google.com/googlehealth/answer/14506680), Health Sync, Samsung Health and other apps share through it, so turn on Health Connect inside those apps too.

More switches, each off until you want it:

- **Bring in workouts from other apps:** runs, rides and more from watches and trackers, such as [Gadgetbridge](https://gadgetbridge.org/basics/integrations/health-connect/). A workout that both apps recorded appears once.
- **Share my weigh-ins:** weight and body fat, also those from openScale.
- **Read my meals** and **Share foods I log here:** for [MyFitnessPal and other food apps](food.md#myfitnesspal).

- Health Connect has no place for impedance or muscle, so those need openScale or a file.
- Android lets an app read only the 30 days before you gave permission. Older weigh-ins can come from a file.
- If you connected before version 1.5, turn **Read my weight and body fat** off and on once, to allow the extra readings.

## Other apps, with a file

Workouts, runs, food and weigh-ins from other apps can come in as files, and yours can go out. See [Your data](data.md#other-apps).

## A file from any scale app

Import a CSV with a date and a weight column. Every column of an openScale export is read too, and so are the files Repboard exports.

openScale's file does not name its units. Repboard works out pounds or kilograms from the BMI column, or uses your weight setting when there is none. It expects lengths in centimeters.

## The body composition page

Open **Progress** and tap **See body composition** under your weight.

![Muscle in each arm, leg and the trunk](screens/phone-body.png)

- **Arms, legs and trunk:** muscle or fat in each, in weight and in percent of the usual amount for your height and sex, with the usual range shaded: 85 to 115 percent for muscle, 80 to 160 for fat.
- **Left and right:** how much more muscle one side has.
- **Compare:** any weigh-in with the one before, the first one, or any other.
- **Play over time:** steps through your weigh-ins on the figure.
- **Every measurement:** tap one for its chart.

The weights of the parts need all ten impedances from a scale with a handle, and your height. Height and sex come with openScale's data, or you can type them in. The calculation follows the method that eight-electrode scales use, with ten impedances, and gives the same results as its reference table. The usual range is for adults.

## What the numbers mean

A scale sends a weak current through your body and measures the resistance, which is the impedance. Everything else is an estimate from that and your height, age and sex. Trends over weeks say more than single readings. Weigh in at the same time of day, before a workout and after using the toilet.
