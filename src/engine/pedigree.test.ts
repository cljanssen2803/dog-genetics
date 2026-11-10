/**
 * INBREEDING MATHS
 *
 * The inbreeding percentage is the number the whole game warns you about, and
 * it is the one number a player cannot sanity-check by eye. Fortunately the
 * right answers for simple family trees are known exactly, so we can check
 * against them: full siblings 25%, parent to child 25%, half siblings 12.5%,
 * first cousins 6.25%, strangers 0%.
 */

import { describe, expect, it } from 'vitest';
import { Kinship } from './pedigree';
import { type Dog, createFounder } from './dog';
import { Rng } from './rng';

/** A small family tree built by hand, so the right answers are known. */
function family() {
  const dogs = new Map<string, Dog>();
  let n = 0;
  const make = (name: string, sex: 'M' | 'F', birthMonth: number, sireId?: string, damId?: string) => {
    const dog = createFounder(new Rng(++n), {
      breedKey: 'labrador',
      sex,
      name,
      currentMonth: birthMonth,
      ageMonths: 0,
      wildcards: false,
    });
    dog.id = name;
    dog.birthMonth = birthMonth;
    dog.sireId = sireId;
    dog.damId = damId;
    dogs.set(name, dog);
    return dog;
  };

  // Two unrelated founders and their children.
  make('founderM', 'M', 0);
  make('founderF', 'F', 0);
  make('brother', 'M', 24, 'founderM', 'founderF');
  make('sister', 'F', 24, 'founderM', 'founderF');

  // A second, unrelated female, giving half-siblings through the same sire.
  make('outsiderF', 'F', 0);
  make('halfSister', 'F', 24, 'founderM', 'outsiderF');

  const kinship = new Kinship((id) => dogs.get(id));
  return { dogs, kinship, make };
}

describe('inbreeding coefficient', () => {
  it('is zero for two unrelated dogs', () => {
    const { kinship } = family();
    expect(kinship.projectedCoi('founderM', 'founderF')).toBe(0);
  });

  it('is 25% for a full brother and sister', () => {
    const { kinship } = family();
    expect(kinship.projectedCoi('brother', 'sister')).toBeCloseTo(0.25, 6);
  });

  it('is 25% for a parent bred to its own child', () => {
    const { kinship } = family();
    expect(kinship.projectedCoi('founderM', 'sister')).toBeCloseTo(0.25, 6);
  });

  it('is 12.5% for half siblings', () => {
    const { kinship } = family();
    expect(kinship.projectedCoi('brother', 'halfSister')).toBeCloseTo(0.125, 6);
  });

  it('is 6.25% for first cousins', () => {
    const { dogs, make } = family();
    // Give the brother and the sister each a litter by unrelated mates; their
    // puppies are first cousins.
    make('mateF', 'F', 12);
    make('mateM', 'M', 12);
    make('cousinA', 'M', 48, 'brother', 'mateF');
    make('cousinB', 'F', 48, 'mateM', 'sister');

    const kinship = new Kinship((id) => dogs.get(id));
    expect(kinship.projectedCoi('cousinA', 'cousinB')).toBeCloseTo(0.0625, 6);
  });

  it('reads a dog’s own inbreeding off its parents', () => {
    const { dogs, make } = family();
    make('inbredPup', 'M', 48, 'brother', 'sister');
    const kinship = new Kinship((id) => dogs.get(id));
    expect(kinship.inbreeding(dogs.get('inbredPup')!)).toBeCloseTo(0.25, 6);
    // A founder has no parents, so it is not inbred.
    expect(kinship.inbreeding(dogs.get('founderM')!)).toBe(0);
  });

  it('climbs when inbreeding is repeated down the generations', () => {
    const { dogs, make } = family();
    make('gen1', 'M', 48, 'brother', 'sister');
    make('gen1b', 'F', 48, 'brother', 'sister');
    make('gen2', 'M', 72, 'gen1', 'gen1b');
    const kinship = new Kinship((id) => dogs.get(id));

    const first = kinship.inbreeding(dogs.get('gen1')!);
    const second = kinship.inbreeding(dogs.get('gen2')!);
    expect(second).toBeGreaterThan(first);
    expect(second).toBeLessThanOrEqual(1);
  });

  it('never returns a nonsense figure', () => {
    const { dogs, kinship } = family();
    for (const a of dogs.values()) {
      for (const b of dogs.values()) {
        const coi = kinship.projectedCoi(a.id, b.id);
        expect(Number.isFinite(coi)).toBe(true);
        expect(coi).toBeGreaterThanOrEqual(0);
        expect(coi).toBeLessThanOrEqual(1);
      }
    }
  });
});
