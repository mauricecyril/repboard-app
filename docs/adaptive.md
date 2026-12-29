# Your body

Repboard can build workouts for pregnancy, injury, disability, limb loss and illness. Everything here is under **Settings**, for each profile, and stays on your devices.

> Talk to a doctor, midwife or physiotherapist first. These rules follow published guidance, but they cannot know your history, and their advice comes before anything the app shows. Use caution and stop if something hurts or feels wrong. Repboard comes with [no warranty](../README.md#safety-and-no-warranty).

![Body settings on a phone](screens/phone-body.png)

## What you can set

| Setting | What changes |
| --- | --- |
| Pregnancy: first, second or third trimester | No jumps, hanging, balance tools or fast heavy lifts, and effort stays where you can talk. From the second trimester, nothing lying on your back or front, no crunches and no hard twists |
| Gave birth recently | Breathing, pelvic floor, walking and gentle strength. No jumps, crunches or heavy lifts |
| Each arm and leg: full use, weaker, cannot move, injured or missing (below or above the elbow or knee) | Only moves that the limb can do or does not need. When one side works, the app says so, such as "Right arm only", and you do not switch sides |
| Prosthetic arm or leg on | A prosthetic leg adds standing moves. A prosthetic arm never holds your weight or a heavy load |
| I train in a wheelchair | Seated moves in the wheelchair, with your legs resting |
| I need support to sit upright | No leaning, far reaches or sitting without a backrest |
| I can get down to the floor and up again | Turn it off to leave out every floor move |
| I lose my balance easily | Seated moves, held moves and moves on two feet |

Settings work together, so you can set a weak side and poor balance at the same time. The page counts how many moves suit you. Workouts, warm-ups, cool-downs, plans, swaps and custom workouts all follow the same rules, and a move that does not suit you says so on its page.

The coach shows your body in every drawing style: a bump, a shorter limb, a prosthesis, a sling, a walking boot, a wheelchair, or a blue band on a weaker limb. The TV shows the same coach.

![Coaches for different bodies](screens/bodies.png)

[Sore spots](guide.md#sore-spots) is separate. Use it for pain in one place, and **Injured** here for a limb that has to stay still.

## Illness

Choose **I'm ill** or **Recovering** on the Workout page under **How do you feel?** Your plan keeps its days, and each workout keeps its length, but reps, pace and weights drop. Nothing jumps. You choose how far under **Settings, Illness and recovery**:

| | Usual effort | Usual weight |
| --- | --- | --- |
| Ill | 50% | 40% |
| Recovering | 70% | 70% |

Workouts done this way do not change your next suggested weights. With a fever, a deep cough, chest symptoms, aching muscles or an upset stomach, rest instead and skip the day.

## Skipped days

When you skip a planned day, pick a reason: ill, injured, tired, needed a rest, no time, travelling, family or friends, no equipment, not in the mood or something else. You can also add a reason to a day you missed. [Summaries](summaries.md) count the reasons, and coaching uses them. For example, it suggests a slow return after an illness, not a smaller plan.

## Recovery workouts

**Recovery** is a workout type of its own: slow movement, a little gentle strength, then long stretches and breathing. It has three formats: easy movement, joint care, and stretch and breathe.

## Where the rules come from

**Pregnancy and birth**

- [Canadian guideline, 2019](https://www.gov.nl.ca/tcar/files/Canadian-Guideline-for-Physical-Activity-Throughout-Pregnancy.pdf): 150 minutes or more of moderate activity a week over at least three days, mixing aerobic and strength work, with pelvic floor training. It lists the conditions that rule exercise out, such as persistent bleeding, premature labour, pre-eclampsia, and placenta previa after 28 weeks.
- [ACOG Committee Opinion 804](https://pubmed.ncbi.nlm.nih.gov/33481513/) and [UCLA Health's overview](https://www.uclahealth.org/sites/default/files/documents/2d/exercise-pregnancy-alan-grusky-md-april-17-2024.pdf): avoid falls and contact, avoid lying flat for long later on, use the talk test, know the signs to stop, and return gradually after birth.

**Wheelchair and spinal cord injury**

- [Exercise guidelines for adults with spinal cord injury, 2018](https://link.springer.com/article/10.1038/s41393-017-0017-3): at least 20 minutes of moderate to vigorous aerobic work and three sets for each working muscle group, twice a week.
- [Shoulder study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10208257): shoulder blade work such as punches, hugs and raises in the plane of the shoulder blade. Wheelchair users rely on their shoulders, so these workouts include plenty of pulling.

**Limb loss, stroke and one weaker side**

- [NCHPAD on amputation](https://nchpad.org/51/386/Amputation): sit with your feet flat for balance, and check the fit of the prosthesis and your skin.
- [NCHPAD on stroke](https://www.nchpad.org/resources/stroke/): strength work two or three days a week, light to moderate effort, no breath-holding, support against falls, and medical clearance first.

**Illness**

- [Review in the British Journal of Sports Medicine](https://bjsm.bmj.com/content/early/2021/12/15/bjsports-2021-104719): symptoms of colds and flu last about a week, and fever, chills and heavy fatigue go with a longer absence. It also notes that the popular "neck check" has not been proven. The percentages above are Repboard's own cautious starting points, not from a study.

The rules for single moves follow this guidance and general practice. No study backs each one. They are in `src/engine/able.ts` and `src/engine/ease.ts`.
