# Food tracking

Repboard can count calories, protein, carbs and fat in your journal. It is off until you turn it on, and everything stays on your devices.

> Targets are estimates for healthy adults, not a diet plan. Ask a doctor or dietitian first if you are pregnant, breastfeeding, under 18, live with diabetes, kidney disease or another condition, or have had an eating disorder. If counting makes you anxious, turn it off.

![A day of food in the journal](screens/phone-food.png)

## Set it up

1. Open **Journal**, tap a day, and turn on food tracking.
2. Choose what you are after: lose fat, stay the same or gain muscle.
3. Fill in your height and age. Your weight comes from your last weigh-in.
4. Keep the targets, or type your own.

## Log food

Tap **+** next to a meal.

- **Search** a built-in list of about 4,800 foods. It works without internet.
- **Type the numbers** from a label, and save the food if you eat it often.
- **My foods** lists what you saved. Give each food your own portion, such as "1 bowl", its weight if you know it, calories and macros. Tap the pencil to change or remove one.
- **Barcode:** type its digits to look a product up in [Open Food Facts](https://world.openfoodfacts.org), a free and open database that anyone can edit. This is off until you turn it on, and only the barcode is sent. Check the numbers against the label.

## MyFitnessPal

Repboard and MyFitnessPal meet in Health Connect on Android. MyFitnessPal does not let other apps connect to it directly.

1. In MyFitnessPal, connect Health Connect and allow it to read exercise and calories and to write nutrition. Their [guide](https://support.myfitnesspal.com/hc/en-us/articles/10553948248973-How-to-link-Health-Connect-with-MyFitnessPal-and-fix-syncing-problems) shows where.
2. In Repboard, open **Settings, Scales and health apps**.
3. Turn on **Read my meals** to see your MyFitnessPal meals in the journal.
4. Turn on **Save my workouts there** to send workouts with their calories.

Good to know:

- If you saved workouts to Health Connect before version 1.10, turn that switch off and on once, to allow the calories. MyFitnessPal ignores workouts without them.
- MyFitnessPal only takes workouts that reach it before midnight on the same day.
- Log each meal in one app. Food typed into both counts twice.
- It needs Android 10 or newer for MyFitnessPal. There is no such link on iPhone, Windows, Mac or Linux, but [sync](sync.md) carries the meals to your other devices.

## How targets are worked out

| Part | Rule |
| --- | --- |
| Energy at rest | The Mifflin-St Jeor equation, from weight, height, age and sex |
| A normal day | Energy at rest times 1.2 for mostly sitting, up to 1.725 for physical work |
| Lose fat | Aims for half a percent of body weight a week. Never more than a fifth below a normal day, and never below energy at rest |
| Gain muscle | A tenth more, up to 300 kcal |
| Protein | 1.6 g for each kilogram, or 2 g when losing fat |
| Fat | 30 percent of calories, and at least 0.6 g for each kilogram |
| Carbs | The rest |
| Workouts | Raise that day's target by the energy above rest. You can turn this off |

Protein and fat count body weight only up to a BMI of 27, so they stay sensible for larger bodies. Under 18, when pregnant or after giving birth recently, and below a BMI of 18.5, the target never goes under what your body uses. The second and third trimesters add 340 and 452 kcal.

Workout calories come from the type, the minutes and your weight. They can be off by a third either way.

## Where it comes from

- Foods: [USDA National Nutrient Database, SR28](https://www.ars.usda.gov/northeast-area/beltsville-md-bhnrc/beltsville-human-nutrition-research-center/methods-and-application-of-food-composition-laboratory/mafcl-site-pages/sr11-sr28/), in the public domain.
- Products: [Open Food Facts](https://world.openfoodfacts.org), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- Workout energy: [2024 Compendium of Physical Activities](https://pacompendium.com/conditioning-exercise).
- Protein and speed of weight loss: [ISSN on protein](https://link.springer.com/article/10.1186/s12970-017-0177-8) and [on diets](https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/).
- Pregnancy: [University of Washington](https://depts.washington.edu/pwdlearn/revfirststeps/module2/3b.php).
