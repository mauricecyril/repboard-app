// Writes docs/moves.md, the list of every move and what it needs. Run it with `npm run moves`.
import { writeFileSync } from 'node:fs';
import { EXERCISES, type Exercise } from '../src/data/exercises.ts';
import { JOINTS, strain, type Joint } from '../src/engine/joints.ts';
import { needs } from '../src/ui/needs.ts';

const GROUPS: [string, Exercise['pattern'][]][] = [['Squats and calves', ['squat']], ['Lunges', ['lunge']], ['Hinges and glutes', ['hinge']], ['Chest', ['push']], ['Shoulders', ['press']], ['Back', ['pull']], ['Arms', ['arms']], ['Full body', ['full']], ['Core', ['core']], ['Cardio', ['cardio']], ['Mobility', ['mobility']]];
const out = ['# Every move', '', `All ${EXERCISES.length} moves, what they work and what they need. **Loads** names the joints a move asks a lot of, which is what the [sore spots](guide.md#sore-spots) setting goes by. This page is made by \`npm run moves\`.`];
for (const [name, p] of GROUPS) { const l = EXERCISES.filter((e) => p.includes(e.pattern)); out.push('', `## ${name}`, '', '| Move | Works | Needs | Level | Loads |', '| --- | --- | --- | --- | --- |', ...l.map((e) => `| ${e.name} | ${e.muscles.map((m) => (m === 'lowerback' ? 'lower back' : m)).join(', ')} | ${needs(e)} | ${e.level} | ${(Object.keys(JOINTS) as Joint[]).filter((j) => strain(e, j) === 2).map((j) => JOINTS[j].name.toLowerCase()).join(', ')} |`)); }
writeFileSync(new URL('../docs/moves.md', import.meta.url), out.join('\n') + '\n'); console.log(EXERCISES.length);
