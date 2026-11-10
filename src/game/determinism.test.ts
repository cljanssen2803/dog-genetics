/**
 * THE SAME SEED MUST ALWAYS PRODUCE THE SAME WORLD
 *
 * Every random thing in the game — which puppy gets which gene, who dies
 * when, which outside dogs are offered — comes from one numbered stream
 * started by the project's seed. Two projects given the same seed and the
 * same decisions must end up identical, down to the last gene.
 *
 * This matters beyond tidiness. It is what makes a saved game a *recording*:
 * if the world is a pure function of (seed + what the player did), then the
 * save can be the list of moves rather than the whole world, undo is just
 * replaying one move fewer, and a bug report is a file that reproduces
 * exactly. Everything planned for the save format rests on this test.
 */

import { describe, expect, it } from 'vitest';
import {
  type Project,
  activeDogs,
  advanceMonth,
  breedPair,
  createProject,
  placeDog,
  recordGeneration,
  setRetention,
} from './project';
import { triageLitter } from './assist';
import { HEARTHDOG } from '../engine/standard';
import { ageMonths } from '../engine/dog';

/**
 * Play a fixed script. No randomness in the script itself: every choice is
 * made by sorting on something stable, so the only source of variation is
 * the project's own seeded stream.
 */
function playScript(seed: number, months: number): Project {
  const project = createProject({ name: 'Test', standard: structuredClone(HEARTHDOG), seed });

  while (project.month < months) {
    for (const litter of project.litters) {
      for (const advice of triageLitter(project, litter)) {
        if (advice.choice === 'pet') placeDog(project, advice.dog.id, advice.placement ?? 'familyCompanion');
        else setRetention(project, advice.dog.id, advice.choice);
      }
    }

    // Breed the oldest eligible pair, chosen by name so the choice is stable.
    const grown = activeDogs(project)
      .filter((d) => ageMonths(d, project.month) >= 24 && !d.breedingRetired)
      .sort((a, b) => a.name.localeCompare(b.name));
    const sire = grown.find((d) => d.sex === 'M');
    const dam = grown.find((d) => d.sex === 'F');
    if (sire && dam && project.pregnancies.length === 0) breedPair(project, sire.id, dam.id);

    if (project.month % 24 === 0) recordGeneration(project);
    advanceMonth(project);
  }

  return project;
}

/** The world, with the bits that are allowed to differ between runs removed. */
function worldOf(project: Project) {
  return JSON.stringify({
    month: project.month,
    generation: project.generation,
    rngCursor: project.rngCursor,
    dogs: Object.values(project.dogs)
      .map((d) => ({
        name: d.name,
        sex: d.sex,
        genotype: d.genotype,
        observed: d.observed,
        birthMonth: d.birthMonth,
        deathMonth: d.deathMonth,
        status: d.status,
        coi: d.coi,
        sire: d.sireId ? project.dogs[d.sireId]?.name : null,
        dam: d.damId ? project.dogs[d.damId]?.name : null,
      }))
      // Sorted by name: the ids contain a timestamp, the order does not matter.
      .sort((a, b) => a.name.localeCompare(b.name)),
    litters: project.litters.map((l) => ({ born: l.bornMonth, coi: l.coi, size: l.puppyIds.length })),
  });
}

describe('a seeded world', () => {
  it('replays identically from the same seed and the same decisions', () => {
    const first = playScript(4242, 96);
    const second = playScript(4242, 96);

    expect(Object.keys(first.dogs).length).toBeGreaterThan(10);
    expect(worldOf(second)).toBe(worldOf(first));
  });

  it('produces a different world from a different seed', () => {
    const a = playScript(1, 96);
    const b = playScript(2, 96);
    expect(worldOf(b)).not.toBe(worldOf(a));
  });

  it('keeps its place in the random stream', () => {
    // The cursor only ever moves forward, and replaying lands on the same number.
    const a = playScript(77, 60);
    const b = playScript(77, 60);
    expect(a.rngCursor).toBe(b.rngCursor);
    expect(a.rngCursor).toBeGreaterThan(0);
  });

  it('never lets a dog be its own ancestor', () => {
    const project = playScript(9, 120);
    for (const dog of Object.values(project.dogs)) {
      expect(dog.sireId).not.toBe(dog.id);
      expect(dog.damId).not.toBe(dog.id);

      // Walk the whole way up looking for the dog itself. An ancestor turning
      // up twice is not a fault — that is exactly what inbreeding is, and in
      // a closed kennel it is the normal case. What must never happen is
      // arriving back at the dog you started from, which would be a loop and
      // would hang the pedigree screen and the inbreeding maths.
      const walked = new Set<string>();
      const queue = [dog.sireId, dog.damId].filter(Boolean) as string[];
      while (queue.length) {
        const id = queue.shift()!;
        expect(id, `${dog.name} is its own ancestor`).not.toBe(dog.id);
        if (walked.has(id)) continue;
        walked.add(id);
        const parent = project.dogs[id];
        if (parent?.sireId) queue.push(parent.sireId);
        if (parent?.damId) queue.push(parent.damId);
      }
    }
  });

  it('keeps the world self-consistent after a long run', () => {
    const project = playScript(31, 180);

    for (const dog of Object.values(project.dogs)) {
      // Parents must exist and be the right sex.
      if (dog.sireId) {
        const sire = project.dogs[dog.sireId];
        expect(sire, `${dog.name} has a missing sire`).toBeDefined();
        expect(sire.sex, `${dog.name}'s sire is not male`).toBe('M');
        expect(sire.birthMonth, `${dog.name} born before its sire`).toBeLessThan(dog.birthMonth);
      }
      if (dog.damId) {
        const dam = project.dogs[dog.damId];
        expect(dam, `${dog.name} has a missing dam`).toBeDefined();
        expect(dam.sex, `${dog.name}'s dam is not female`).toBe('F');
        expect(dam.birthMonth, `${dog.name} born before its dam`).toBeLessThan(dog.birthMonth);
      }
      // A dog cannot die before it was born.
      if (dog.deathMonth !== undefined) expect(dog.deathMonth).toBeGreaterThanOrEqual(dog.birthMonth);
    }

    // Every litter's puppies point back at that litter.
    for (const litter of project.litters) {
      for (const id of litter.puppyIds) {
        const pup = project.dogs[id];
        if (!pup) continue;
        expect(pup.litterId).toBe(litter.id);
      }
    }
  });
});
