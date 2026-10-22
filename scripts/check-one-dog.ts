/**
 * Plays a one-dog chase the way a player reaches it — tick features in the
 * Lab, take the breeds the Lab recommends, then follow the card every turn.
 * Reports whether it finishes, and whether the dog it declares really has
 * everything that was asked for.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/_onedog.ts
 */

import {
  activeDogs,
  adoptOutsideDog,
  advanceMonth,
  breedPair,
  createProject,
  kennelCount,
  placeDog,
  recordGeneration,
  searchOutsideDogs,
  setRetention,
} from '../src/game/project';
import { nextStep, planGeneration, triageLitter } from '../src/game/assist';
import { assessQuest, closestDog } from '../src/game/analytics';
import { checkMilestones } from '../src/game/story';
import { asOneDogWish, buildStandard, founderPlan, matchBreeds, matchPairs } from '../src/game/lab';
import { scoreDog } from '../src/engine/standard';
import { ageMonths } from '../src/engine/dog';

/** Three wish lists a player might tick in the Lab. */
const WISHES: { label: string; features: string[] }[] = [
  { label: 'small, merle, blue eyes, curled tail', features: ['sizeS', 'merle', 'blueEyes', 'tail_curled'] },
  { label: 'big, curly, chocolate', features: ['sizeL', 'coatCurly', 'colChocolate'] },
  { label: 'short-legged, ticked, drop ears', features: ['shortLegs', 'ticking', 'ear_drop'] },
];

function play(features: string[], seed: number, years = 25) {
  const singles = matchBreeds(features);
  const plan = founderPlan(singles, matchPairs(features, singles));
  const project = createProject({
    name: 'My dog',
    standard: asOneDogWish(buildStandard(features, 'My dog')),
    seed,
    founderBreeds: plan,
    goal: 'oneDog',
  });

  let taps = 0;
  while (project.month < years * 12 && !project.foundDogId) {
    taps += 1;
    const a = nextStep(project).action;

    if (a.kind === 'evaluate') {
      for (const litter of project.litters) {
        for (const x of triageLitter(project, litter)) {
          if (x.choice === 'pet') placeDog(project, x.dog.id, x.placement ?? 'familyCompanion');
          else setRetention(project, x.dog.id, x.choice);
        }
      }
    } else if (a.kind === 'makeRoom') {
      const inWhelp = new Set(project.pregnancies.map((p) => p.damId));
      const worst = activeDogs(project)
        .filter((d) => ageMonths(d, project.month) >= 4 && !inWhelp.has(d.id))
        .sort((x, y) => scoreDog(x, project.standard, true).total - scoreDog(y, project.standard, true).total);
      for (let i = 0; i < a.over && i < worst.length; i++) placeDog(project, worst[i].id, 'familyCompanion');
    } else if (a.kind === 'breed') {
      for (const p of a.plan.pairings) {
        const alive = activeDogs(project);
        if (alive.some((d) => d.id === p.dam.id) && alive.some((d) => d.id === p.sire.id)) {
          breedPair(project, p.sire.id, p.dam.id);
        }
      }
      if (a.plan.pairings.length === 0) advanceMonth(project);
    } else if (a.kind === 'outcross') {
      const found = searchOutsideDogs(
        project,
        a.carrying
          ? { kind: 'breed', breedKey: plan[0] ?? 'labrador', carrying: a.carrying, sex: a.sex }
          : { kind: 'random', sex: a.sex },
        4,
      );
      const best = found.sort(
        (x, y) => scoreDog(y, project.standard, true).total - scoreDog(x, project.standard, true).total,
      )[0];
      if (best && kennelCount(project) < project.kennelCapacity) adoptOutsideDog(project, best);
      else advanceMonth(project);
    } else if (a.kind === 'closeGeneration') {
      recordGeneration(project);
    } else if (a.kind === 'look') {
      break;
    } else {
      for (let i = 0; i < (a.kind === 'advance' && a.months ? a.months : 1); i++) advanceMonth(project);
    }
    checkMilestones(project);
  }

  return { project, taps, quest: assessQuest(project), closest: closestDog(project) };
}

for (const wish of WISHES) {
  console.log(`\n=== "${wish.label}" (${wish.features.join(', ')}) ===`);
  console.log('seed  years  gen  taps  result');
  for (const seed of [1, 2]) {
    const r = play(wish.features, seed);
    const won = r.project.foundDogId ? r.project.dogs[r.project.foundDogId] : null;
    console.log(
      `${String(seed).padStart(4)}  ${(r.project.month / 12).toFixed(1).padStart(5)}  ${String(
        r.project.generation,
      ).padStart(3)}  ${String(r.taps).padStart(4)}  ${
        won
          ? `WON — ${won.name}`
          : `not yet — ${r.quest.standardisation}%, closest ${r.closest?.goalsHit ?? 0}/${r.closest?.goalsTotal ?? 0}`
      }`,
    );
    if (seed === 1) {
      for (const c of r.quest.criteria) console.log(`        ${c.met ? '[x]' : '[ ]'} ${c.label} — ${c.detail}`);
      // The declared winner must really have every single wish.
      if (won) {
        const score = scoreDog(won, r.project.standard);
        // The game's own bar for a goal being satisfied: inside the range the
        // player said they would accept (0.35), not the narrower preferred one.
        const missed = score.breakdown.filter((b) => b.score < 0.35).map((b) => `${b.label} (${b.actual})`);
        console.log(
          missed.length === 0
            ? `        ✓ ${won.name} hits all ${score.goalsTotal} wishes`
            : `        ✗ ${won.name} was declared the winner but MISSES: ${missed.join('; ')}`,
        );
      }
    }
  }
}
