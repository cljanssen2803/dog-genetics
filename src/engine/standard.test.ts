/**
 * SCORING
 *
 * Every number the player is shown comes out of here, so the rules have to
 * hold no matter what standard and what dog you put in. Two things get
 * checked: the colour matcher (which used to read "blue eyes" as a coat
 * colour), and the invariants that must be true of every score ever produced.
 */

import { describe, expect, it } from 'vitest';
import {
  type BreedStandard,
  FREE_PLAY,
  GOAL_HIT,
  HEARTHDOG,
  MOUSIE,
  blankStandard,
  colourMatch,
  isScoreless,
  scoreDog,
  setGoal,
} from './standard';
import { createFounder } from './dog';
import { Rng } from './rng';
import { BREEDS } from './breeds';

describe('colour wishes', () => {
  const match = (wish: string, coat: string, eyes: string) => colourMatch(wish, { name: coat, eyeName: eyes });

  it('reads "blue eyes" as being about the eyes, not the coat', () => {
    // The bug: a blue merle with brown eyes satisfied a wish for blue eyes,
    // because the word "blue" appeared in its coat name.
    expect(match('blue eyes', 'Blue merle', 'dark brown')).toBeLessThan(GOAL_HIT);
    expect(match('blue eyes', 'Blue merle', 'blue')).toBeGreaterThanOrEqual(GOAL_HIT);
    expect(match('amber eyes', 'Chocolate', 'amber')).toBeGreaterThanOrEqual(GOAL_HIT);
    expect(match('amber eyes', 'Chocolate', 'dark brown')).toBeLessThan(GOAL_HIT);
  });

  it('scores the share of a multi-part wish that is actually met', () => {
    // Merle yes, blue eyes no: halfway, not a hit and not a zero.
    const half = match('merle with blue eyes', 'Blue merle', 'dark brown');
    expect(half).toBeGreaterThan(0.3);
    expect(half).toBeLessThan(GOAL_HIT);
    expect(match('merle with blue eyes', 'Blue merle', 'blue')).toBe(1);
  });

  it('matches ordinary coat wishes', () => {
    expect(match('chocolate and tan', 'Chocolate with tan points', 'amber')).toBeGreaterThanOrEqual(GOAL_HIT);
    expect(match('chocolate and tan', 'Black', 'dark brown')).toBeLessThan(GOAL_HIT);
    expect(match('lilac', 'Lilac and white', 'pale amber')).toBeGreaterThanOrEqual(GOAL_HIT);
    expect(match('brindle', 'Black', 'dark brown')).toBeLessThan(GOAL_HIT);
  });

  it('treats an empty wish as nothing to miss', () => {
    expect(match('', 'Black', 'dark brown')).toBe(1);
    expect(match('   ', 'Anything', 'any')).toBe(1);
  });
});

describe('every score', () => {
  /** A spread of real dogs to throw at every standard. */
  const dogs = BREEDS.slice(0, 40).map((breed, i) =>
    createFounder(new Rng(1000 + i), {
      breedKey: breed.key,
      sex: i % 2 ? 'M' : 'F',
      name: `test${i}`,
      currentMonth: 0,
      ageMonths: 36,
    }),
  );

  const standards: { label: string; standard: BreedStandard }[] = [
    { label: 'Hearthdog', standard: HEARTHDOG },
    { label: 'Mousie', standard: MOUSIE },
    { label: 'blank', standard: blankStandard('blank') },
    { label: 'free play', standard: FREE_PLAY },
  ];

  it('lands between 0 and 100 and is never NaN', () => {
    for (const { label, standard } of standards) {
      for (const dog of dogs) {
        for (const useBreedingValue of [false, true]) {
          const score = scoreDog(dog, standard, useBreedingValue);
          expect(Number.isFinite(score.total), `${label}/${dog.name}`).toBe(true);
          expect(score.total, `${label}/${dog.name}`).toBeGreaterThanOrEqual(0);
          expect(score.total, `${label}/${dog.name}`).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('never claims to hit more goals than it was given', () => {
    for (const { standard } of standards) {
      for (const dog of dogs) {
        const score = scoreDog(dog, standard);
        expect(score.goalsHit).toBeGreaterThanOrEqual(0);
        expect(score.goalsHit).toBeLessThanOrEqual(score.goalsTotal);
        expect(score.goalsTotal).toBe(score.breakdown.length);
      }
    }
  });

  it('only says a dog meets the standard when every important goal is satisfied', () => {
    // This is the rule the whole game turns on, and it was quietly untrue for
    // ear and tail goals, which were scored but never counted.
    for (const { label, standard } of standards) {
      for (const dog of dogs) {
        const score = scoreDog(dog, standard);
        if (!score.meetsStandard) continue;
        for (const row of score.breakdown) {
          if (row.priority < 3) continue;
          expect(
            row.score,
            `${label}: ${dog.name} "meets the standard" while missing ${row.label} (${row.actual})`,
          ).toBeGreaterThanOrEqual(0.35);
        }
      }
    }
  });

  it('judges nothing when nothing was asked for', () => {
    expect(isScoreless(FREE_PLAY)).toBe(true);
    for (const dog of dogs) {
      const score = scoreDog(dog, FREE_PLAY);
      expect(score.goalsTotal).toBe(0);
      expect(score.meetsStandard).toBe(false);
    }
  });

  it('gives a dog that carries what it needs more credit as a parent than as a pet', () => {
    // A chocolate carrier looks black but is halfway to a chocolate puppy.
    const standard: BreedStandard = { ...blankStandard('chocolate') };
    setGoal(standard, { kind: 'colour', text: 'chocolate', priority: 4 });
    const carrier = createFounder(new Rng(7), {
      breedKey: 'labrador',
      sex: 'M',
      name: 'carrier',
      currentMonth: 0,
      ageMonths: 36,
    });
    carrier.genotype.locusB = ['B', 'b'];
    carrier.genotype.locusE = ['E', 'E'];

    const asPet = scoreDog(carrier, standard).total;
    const asParent = scoreDog(carrier, standard, true).total;
    expect(asParent).toBeGreaterThan(asPet);
  });
});
