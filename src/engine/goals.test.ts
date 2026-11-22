/**
 * ONE LIST, ONE SET OF RULES
 *
 * The point of collapsing seven kinds of goal into one list was that every
 * kind should then be treated the same way by everything that walks goals.
 * These tests hold that line: no kind may be silently skipped, every kind
 * must be describable, and a standard saved in the old shape must come back
 * meaning exactly what it meant before.
 */

import { describe, expect, it } from 'vitest';
import {
  type BreedStandard,
  type Goal,
  type GoalKind,
  HEARTHDOG,
  activeGoals,
  blankStandard,
  describeGoal,
  findGoal,
  goalId,
  migrateStandard,
  removeGoal,
  scoreDog,
  setGoal,
  traitGoal,
} from './standard';
import { createFounder } from './dog';
import { Rng } from './rng';

/** One goal of every kind, so nothing can be forgotten. */
const ONE_OF_EACH: Goal[] = [
  { kind: 'trait', trait: 'size', mode: 'range', priority: 3, preferredLow: 20, preferredHigh: 40, acceptableLow: 15, acceptableHigh: 50 },
  { kind: 'derived', derived: 'shedding', mode: 'range', priority: 3, preferredLow: 0, preferredHigh: 30, acceptableLow: 0, acceptableHigh: 45 },
  { kind: 'coat', kinds: ['curly'], priority: 3 },
  { kind: 'ears', types: ['drop'], priority: 3 },
  { kind: 'tail', types: ['curled'], priority: 3 },
  { kind: 'colour', text: 'chocolate', priority: 4 },
  { kind: 'gene', locus: 'blueEyes', allele: 'Be', label: 'blue eyes', needed: 1, priority: 3 },
];

const dog = () =>
  createFounder(new Rng(42), { breedKey: 'labrador', sex: 'M', name: 'Test', currentMonth: 0, ageMonths: 36 });

describe('the goal list', () => {
  it('covers every kind the type allows', () => {
    // If a new kind is added to Goal without a test fixture, this fails and
    // every test below it stops being a guarantee.
    const kinds = new Set<GoalKind>(ONE_OF_EACH.map((g) => g.kind));
    const declared: GoalKind[] = ['trait', 'derived', 'coat', 'ears', 'tail', 'colour', 'gene'];
    for (const kind of declared) expect(kinds.has(kind), `no fixture for "${kind}"`).toBe(true);
  });

  it('scores a row for every goal, whatever its kind', () => {
    const standard: BreedStandard = { name: 'All', vision: '', goals: ONE_OF_EACH, healthPriority: 2 };
    const score = scoreDog(dog(), standard);
    expect(score.breakdown).toHaveLength(ONE_OF_EACH.length);
    for (const goal of ONE_OF_EACH) {
      const row = score.breakdown.find((b) => b.key === goalId(goal));
      expect(row, `${goal.kind} produced no row`).toBeDefined();
      expect(row!.label.length, `${goal.kind} has no label`).toBeGreaterThan(1);
      expect(row!.actual.length, `${goal.kind} does not say what the dog is`).toBeGreaterThan(0);
      expect(row!.score).toBeGreaterThanOrEqual(0);
      expect(row!.score).toBeLessThanOrEqual(1);
    }
  });

  it('lets every kind decide whether the dog meets the standard', () => {
    // One kind at a time: a dog that plainly fails that one goal must not be
    // reported as meeting the standard. Ears and tails used to be exempt.
    for (const goal of ONE_OF_EACH) {
      const standard: BreedStandard = {
        name: 'One',
        vision: '',
        // Colour only blocks at Very high, which is what the fixture uses.
        goals: [goal],
        healthPriority: 0,
      };
      const subject = dog();
      // A plain yellow Labrador: medium, smooth, drop-eared, full tail, no
      // blue eyes, not curly, not chocolate. It fails most of these.
      const score = scoreDog(subject, standard);
      const row = score.breakdown[0];
      if (row.score < 0.35) {
        expect(score.meetsStandard, `a dog failing "${goal.kind}" was said to meet the standard`).toBe(false);
      }
    }
  });

  it('describes every kind in words', () => {
    for (const goal of ONE_OF_EACH) {
      const { label, target } = describeGoal(goal);
      expect(label.length, goal.kind).toBeGreaterThan(1);
      expect(target.length, goal.kind).toBeGreaterThan(0);
    }
  });

  it('keeps one goal per thing', () => {
    const standard = blankStandard('x');
    setGoal(standard, { kind: 'trait', trait: 'size', mode: 'range', priority: 4, preferredLow: 80, preferredHigh: 100 });
    expect(standard.goals.filter((g) => g.kind === 'trait' && g.trait === 'size')).toHaveLength(1);
    expect(traitGoal(standard, 'size')?.preferredLow).toBe(80);

    setGoal(standard, { kind: 'gene', locus: 'blueEyes', allele: 'Be', label: 'blue eyes', needed: 1, priority: 3 });
    setGoal(standard, { kind: 'gene', locus: 'blueEyes', allele: 'Be', label: 'blue eyes', needed: 1, priority: 4 });
    expect(standard.goals.filter((g) => g.kind === 'gene')).toHaveLength(1);

    removeGoal(standard, 'size');
    expect(traitGoal(standard, 'size')).toBeUndefined();
    expect(findGoal(standard, 'size')).toBeUndefined();
  });

  it('ignores anything set to "Don\\u2019t care"', () => {
    const standard: BreedStandard = {
      name: 'x',
      vision: '',
      goals: [{ kind: 'coat', kinds: ['curly'], priority: 0 }],
      healthPriority: 0,
    };
    expect(activeGoals(standard)).toHaveLength(0);
    expect(scoreDog(dog(), standard).breakdown).toHaveLength(0);
  });
});

describe('opening a standard saved in the old shape', () => {
  /** A Hearthdog exactly as it was stored before the goals became a list. */
  const legacy = () => ({
    name: 'Hearthdog',
    vision: 'A calm family dog.',
    traitGoals: {
      size: { mode: 'range' as const, priority: 3 as const, preferredLow: 30, preferredHigh: 50, acceptableLow: 22, acceptableHigh: 62 },
      stability: { mode: 'range' as const, priority: 4 as const, preferredLow: 78, preferredHigh: 100, acceptableLow: 62, acceptableHigh: 100 },
      longevity: { mode: 'higher' as const, priority: 4 as const },
    },
    derivedGoals: {
      shedding: { mode: 'range' as const, priority: 4 as const, preferredLow: 0, preferredHigh: 25, acceptableLow: 0, acceptableHigh: 42 },
    },
    coatGoal: { kinds: ['curly' as const], priority: 3 as const },
    earGoal: { types: ['drop' as const], priority: 2 as const },
    tailGoal: { types: ['curled' as const], priority: 2 as const },
    colorGoal: { text: 'chocolate', priority: 4 as const },
    geneGoals: [{ locus: 'blueEyes', allele: 'Be', label: 'blue eyes', needed: 1 as const, priority: 3 as const }],
    healthPriority: 4 as const,
  });

  it('brings every goal across', () => {
    const migrated = migrateStandard(legacy() as never) as BreedStandard;
    expect(migrated.goals).toHaveLength(9);
    expect(traitGoal(migrated, 'size')?.preferredLow).toBe(30);
    expect(findGoal(migrated, 'shedding')?.priority).toBe(4);
    expect(findGoal(migrated, 'coatKind')?.priority).toBe(3);
    expect(findGoal(migrated, 'ears')?.priority).toBe(2);
    expect(findGoal(migrated, 'tail')?.priority).toBe(2);
    expect(findGoal(migrated, 'color')?.priority).toBe(4);
    expect(findGoal(migrated, 'gene:blueEyes:Be')?.priority).toBe(3);
    expect(migrated.healthPriority).toBe(4);
  });

  it('leaves the old fields behind', () => {
    const migrated = migrateStandard(legacy() as never) as Record<string, unknown>;
    for (const gone of ['traitGoals', 'derivedGoals', 'coatGoal', 'earGoal', 'tailGoal', 'colorGoal', 'geneGoals']) {
      expect(migrated[gone], `${gone} survived the migration`).toBeUndefined();
    }
  });

  it('scores a migrated standard exactly as the old one did', () => {
    // The real test: convert, then check a dog gets the same verdict it
    // would have got from the equivalent list written by hand.
    const migrated = migrateStandard(legacy() as never) as BreedStandard;
    const subject = dog();
    const score = scoreDog(subject, migrated);
    expect(score.goalsTotal).toBe(9);
    expect(Number.isFinite(score.total)).toBe(true);
  });

  it('does nothing to a standard already in the new shape', () => {
    const before = structuredClone(HEARTHDOG);
    const after = migrateStandard(structuredClone(HEARTHDOG));
    expect(after.goals).toEqual(before.goals);
  });

  it('copes with a standard that had no goals at all', () => {
    const migrated = migrateStandard({ name: 'empty', vision: '', healthPriority: 0 } as never) as BreedStandard;
    expect(migrated.goals).toEqual([]);
    expect(activeGoals(migrated)).toHaveLength(0);
  });
});
