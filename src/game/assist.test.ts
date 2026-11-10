/**
 * THE ADVICE MUST NOT LIE
 *
 * "Do this next" is the card most players follow without question, so a wrong
 * card is worse than no card. It used to tell a kennel with no females left
 * that "puppies are growing up or mothers are resting" — for 86 in-game
 * months, while nothing whatsoever could happen.
 *
 * Also here: undo. Placing a dog is the one move that cannot be worked around
 * later, so taking it back has to restore the dog exactly, not approximately.
 */

import { describe, expect, it } from 'vitest';
import {
  activeDogs,
  breedPair,
  createProject,
  kennelCount,
  placeDog,
  placementSnapshot,
  undoPlacement,
} from './project';
import { nextStep } from './assist';
import { HEARTHDOG } from '../engine/standard';
import { breedingEligibility } from '../engine/dog';

const newProject = (seed: number) =>
  createProject({ name: 'Test', standard: structuredClone(HEARTHDOG), seed });

describe('when the kennel cannot breed at all', () => {
  it('says so when every female has gone', () => {
    const project = newProject(7);
    for (const dog of activeDogs(project).filter((d) => d.sex === 'F')) {
      placeDog(project, dog.id, 'familyCompanion');
    }

    const step = nextStep(project);
    expect(step.title).toMatch(/female/i);
    expect(step.action.kind).toBe('outcross');
    // The old message. If this ever comes back, the softlock is back.
    expect(step.detail).not.toMatch(/mothers are resting/i);
    expect(step.detail).not.toMatch(/puppies are growing up/i);
  });

  it('says so when every male has gone', () => {
    const project = newProject(9);
    for (const dog of activeDogs(project).filter((d) => d.sex === 'M')) {
      placeDog(project, dog.id, 'familyCompanion');
    }

    const step = nextStep(project);
    expect(step.title).toMatch(/male/i);
    expect(step.action.kind).toBe('outcross');
  });

  it('points the outside search at the sex that is missing', () => {
    const project = newProject(11);
    for (const dog of activeDogs(project).filter((d) => d.sex === 'F')) {
      placeDog(project, dog.id, 'familyCompanion');
    }
    const action = nextStep(project).action;
    expect(action.kind).toBe('outcross');
    if (action.kind === 'outcross') expect(action.sex).toBe('F');
  });

  it('never tells the player to wait when waiting cannot help', () => {
    // Across many seeds, a one-sex kennel must never be told to advance time.
    for (let seed = 1; seed <= 12; seed++) {
      const project = newProject(seed);
      for (const dog of activeDogs(project).filter((d) => d.sex === 'F')) {
        placeDog(project, dog.id, 'familyCompanion');
      }
      expect(nextStep(project).action.kind, `seed ${seed}`).not.toBe('advance');
    }
  });
});

describe('taking a placement back', () => {
  it('restores the dog exactly', () => {
    const project = newProject(3);
    const dog = activeDogs(project)[0];
    const before = {
      count: kennelCount(project),
      status: dog.status,
      retention: dog.retention,
      retired: dog.breedingRetired,
      events: (dog.events ?? []).length,
      log: project.log.length,
    };

    const undo = placementSnapshot(project, dog.id)!;
    placeDog(project, dog.id, 'familyCompanion');
    expect(kennelCount(project)).toBe(before.count - 1);
    expect(dog.status).toBe('placed');

    undoPlacement(project, undo);

    expect(kennelCount(project)).toBe(before.count);
    expect(dog.status).toBe(before.status);
    expect(dog.retention).toBe(before.retention);
    expect(dog.breedingRetired).toBe(before.retired);
    expect(dog.placement).toBeUndefined();
    // No leftover trace in the dog's own story or the project log.
    expect((dog.events ?? []).length).toBe(before.events);
    expect(project.log.length).toBe(before.log);
  });

  it('leaves the dog breedable again', () => {
    const project = newProject(5);
    const dog = activeDogs(project).find((d) => breedingEligibility(d, project.month, undefined).eligible)!;
    const undo = placementSnapshot(project, dog.id)!;
    placeDog(project, dog.id, 'familyCompanion');
    expect(breedingEligibility(dog, project.month, undefined).eligible).toBe(false);

    undoPlacement(project, undo);
    expect(breedingEligibility(dog, project.month, undefined).eligible).toBe(true);
  });

  it('does not disturb a dog that was already kept back from breeding', () => {
    const project = newProject(13);
    const dog = activeDogs(project)[0];
    dog.retention = 'retainNoBreed';
    dog.breedingRetired = true;

    const undo = placementSnapshot(project, dog.id)!;
    placeDog(project, dog.id, 'familyCompanion');
    undoPlacement(project, undo);

    expect(dog.retention).toBe('retainNoBreed');
    expect(dog.breedingRetired).toBe(true);
  });
});

describe('the next step', () => {
  it('always offers something to do', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const project = newProject(seed);
      const step = nextStep(project);
      expect(step.title.length, `seed ${seed}`).toBeGreaterThan(3);
      expect(step.detail.length, `seed ${seed}`).toBeGreaterThan(10);
      expect(step.buttonLabel.length, `seed ${seed}`).toBeGreaterThan(2);
    }
  });

  it('sends you to the puppies once a litter needs sorting', () => {
    const project = newProject(21);
    const sire = activeDogs(project).find((d) => d.sex === 'M')!;
    const dam = activeDogs(project).find((d) => d.sex === 'F')!;
    breedPair(project, sire.id, dam.id);
    // The card should now be about the pregnancy, not about breeding again.
    expect(nextStep(project).action.kind).toBe('advance');
  });
});
