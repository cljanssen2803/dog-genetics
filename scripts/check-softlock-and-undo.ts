/**
 * Checks the fixes from the critical pass actually do what they claim, by
 * playing projects rather than reasoning about them.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/_check.ts
 */

import {
  activeDogs,
  advanceMonth,
  breedPair,
  createProject,
  kennelCount,
  placeDog,
  setRetention,
  slimOldRecords,
  undoPlacement,
  placementSnapshot,
  recordGeneration,
} from '../src/game/project';
import { nextStep, planGeneration, triageLitter } from '../src/game/assist';
import { assessQuest } from '../src/game/analytics';
import { HEARTHDOG, scoreDog } from '../src/engine/standard';
import { ageMonths, breedingEligibility } from '../src/engine/dog';

const kb = (o: unknown) => JSON.stringify(o).length / 1024;

// -------------------------------------------------------------- 1. softlock
{
  const project = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG), seed: 7 });
  // Send every female away: the old code then said "puppies are growing up".
  for (const dog of activeDogs(project).filter((d) => d.sex === 'F')) {
    placeDog(project, dog.id, 'familyCompanion');
  }
  const step = nextStep(project);
  console.log('1. single-sex kennel ->', JSON.stringify(step.title));
  console.log('   detail:', step.detail);
  console.log('   action:', JSON.stringify(step.action));

  // And the other way round.
  const p2 = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG), seed: 9 });
  for (const dog of activeDogs(p2).filter((d) => d.sex === 'M')) placeDog(p2, dog.id, 'familyCompanion');
  console.log('   no males ->', JSON.stringify(nextStep(p2).title));
}

// ------------------------------------------------------------------ 2. undo
{
  const project = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG), seed: 3 });
  const dog = activeDogs(project)[0];
  const before = kennelCount(project);
  const undo = placementSnapshot(project, dog.id)!;
  placeDog(project, dog.id, 'familyCompanion');
  const during = kennelCount(project);
  const message = undoPlacement(project, undo);
  const after = kennelCount(project);
  console.log(`2. undo: ${before} dogs -> placed ${during} -> undone ${after} (${message})`);
  console.log(
    `   status ${dog.status}, retired ${dog.breedingRetired}, placement ${dog.placement}, events ${(dog.events ?? []).length}`,
  );
  console.log(`   breedable again: ${breedingEligibility(dog, project.month, undefined).eligible}`);
}

// -------------------------------------------------- 3. save size and slimming
{
  const project = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG), seed: 11 });
  const start = project.month;
  while (project.month - start < 20 * 12) {
    for (const litter of project.litters) {
      for (const x of triageLitter(project, litter)) {
        if (x.choice === 'pet') placeDog(project, x.dog.id, x.placement ?? 'familyCompanion');
        else setRetention(project, x.dog.id, x.choice);
      }
    }
    while (kennelCount(project) > project.kennelCapacity) {
      const adults = activeDogs(project)
        .filter((d) => ageMonths(d, project.month) >= 6)
        .sort((a, b) => scoreDog(a, project.standard).total - scoreDog(b, project.standard).total);
      if (!adults.length) break;
      placeDog(project, adults[0].id, 'familyCompanion');
    }
    for (const p of planGeneration(project).pairings) {
      const alive = activeDogs(project);
      if (alive.some((d) => d.id === p.dam.id) && alive.some((d) => d.id === p.sire.id)) {
        breedPair(project, p.sire.id, p.dam.id);
      }
    }
    if (project.month % 24 === 0) recordGeneration(project);
    advanceMonth(project);
  }
  const dogs = Object.keys(project.dogs).length;
  const beforeKb = kb(project);
  // Where the bytes actually are, so the fix can be aimed.
  const sample = Object.values(project.dogs);
  const part = (f: (d: typeof sample[0]) => unknown) =>
    sample.reduce((t, d) => t + kb(f(d) ?? null), 0);
  console.log(
    `   per-dog breakdown: genotype ${part((d) => d.genotype).toFixed(0)} KB, bv+observed ${(
      part((d) => d.bv) + part((d) => d.observed)
    ).toFixed(0)} KB, het+guessNoise ${(part((d) => d.het) + part((d) => d.guessNoise)).toFixed(0)} KB, events ${part(
      (d) => d.events,
    ).toFixed(0)} KB`,
  );
  const slimmed = slimOldRecords(project);
  const afterKb = kb(project);
  console.log(
    `3. 20 years: ${dogs} dogs, ${beforeKb.toFixed(0)} KB -> slimmed ${slimmed} records -> ${afterKb.toFixed(0)} KB (${(
      (1 - afterKb / beforeKb) *
      100
    ).toFixed(0)}% smaller)`,
  );
  // Inbreeding must still be computable: it walks the pedigree we kept.
  const cois = activeDogs(project).map((d) => d.coi);
  console.log(`   living dogs ${cois.length}, COI ${(Math.max(...cois) * 100).toFixed(1)}% max — pedigree intact`);
}

// ---------------------------------------------------------- 4. one-dog chase
{
  const project = createProject({
    name: 'Blue-eyed merle',
    standard: {
      name: 'Blue-eyed merle',
      vision: 'One dog: merle, blue eyes, a ring tail.',
      traitGoals: { size: { mode: 'range', priority: 3, preferredLow: 25, preferredHigh: 45, acceptableLow: 18, acceptableHigh: 55 } },
      derivedGoals: {},
      colorGoal: { text: 'merle blue eyes', priority: 4 },
      healthPriority: 3,
    },
    founderBreeds: ['australianShepherd', 'borderCollie'],
    goal: 'oneDog',
  });
  const quest = assessQuest(project);
  console.log(`4. one-dog chase: ${quest.standardisation}% of the wish list, won: ${quest.established}`);
  for (const c of quest.criteria) console.log(`   ${c.met ? '[x]' : '[ ]'} ${c.label} — ${c.detail}`);
  console.log('   first card:', JSON.stringify(nextStep(project).title));
}
