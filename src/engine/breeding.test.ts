/**
 * DOES THE INHERITANCE ACTUALLY WORK?
 *
 * Everything the game says about a dog rests on these rules, and they are the
 * one part nobody can check by looking. A puppy that quietly got its coat gene
 * from the wrong parent would look completely normal on screen and would be
 * wrong in every project forever.
 *
 * So these tests roll thousands of puppies and check the proportions against
 * what school-biology Mendelian ratios say they should be.
 */

import { describe, expect, it } from 'vitest';
import { Rng } from './rng';
import { attemptMating } from './breeding';
import { type Dog, createFounder } from './dog';
import { LOCI, LOCUS_BY_KEY, copies } from './loci';

/** A founder with a genotype we have forced to exactly what the test needs. */
function dogWith(sex: 'M' | 'F', genes: Record<string, [string, string]>, seed = 1): Dog {
  const dog = createFounder(new Rng(seed), {
    breedKey: 'labrador',
    sex,
    name: `${sex}${seed}`,
    currentMonth: 0,
    ageMonths: 36,
    wildcards: false,
  });
  for (const [locus, pair] of Object.entries(genes)) dog.genotype[locus] = [...pair] as [string, string];
  return dog;
}

/** Roll a lot of puppies from one pairing and hand back their genotypes. */
function puppies(sire: Dog, dam: Dog, litters = 400, seed = 99): Dog['genotype'][] {
  const rng = new Rng(seed);
  const out: Dog['genotype'][] = [];
  for (let i = 0; i < litters; i++) {
    const attempt = attemptMating(rng, sire, dam, 24, 0, 2);
    for (const embryo of attempt.pregnancy.embryos) out.push(embryo.genotype);
  }
  return out;
}

describe('single-gene inheritance', () => {
  it('gives a carrier x carrier cross roughly 1:2:1', () => {
    // Both parents carry one copy of the long-coat allele. School biology says
    // a quarter of the puppies should have two copies, half one, a quarter none.
    const sire = dogWith('M', { coatLength: ['L', 'l'] }, 1);
    const dam = dogWith('F', { coatLength: ['L', 'l'] }, 2);
    const litter = puppies(sire, dam);

    const counts = [0, 0, 0];
    for (const g of litter) counts[copies(g, 'coatLength', 'l')] += 1;
    const total = litter.length;

    expect(total).toBeGreaterThan(1000);
    expect(counts[0] / total).toBeCloseTo(0.25, 1);
    expect(counts[1] / total).toBeCloseTo(0.5, 1);
    expect(counts[2] / total).toBeCloseTo(0.25, 1);
  });

  it('gives a carrier x clear cross half carriers and no affected', () => {
    const sire = dogWith('M', { coatLength: ['L', 'l'] }, 3);
    const dam = dogWith('F', { coatLength: ['L', 'L'] }, 4);
    const litter = puppies(sire, dam);

    const carriers = litter.filter((g) => copies(g, 'coatLength', 'l') === 1).length;
    const affected = litter.filter((g) => copies(g, 'coatLength', 'l') === 2).length;

    expect(affected).toBe(0);
    expect(carriers / litter.length).toBeCloseTo(0.5, 1);
  });

  it('breeds true when both parents have two copies', () => {
    const sire = dogWith('M', { coatLength: ['l', 'l'] }, 5);
    const dam = dogWith('F', { coatLength: ['l', 'l'] }, 6);
    const litter = puppies(sire, dam, 60);

    expect(litter.length).toBeGreaterThan(100);
    expect(litter.every((g) => copies(g, 'coatLength', 'l') === 2)).toBe(true);
  });

  it('passes a dominant to about half the litter from a single copy', () => {
    // Merle is dominant: one copy shows. A merle x non-merle pairing is the
    // safe way to breed merles, and should give about half.
    const sire = dogWith('M', { merle: ['M', 'm'] }, 7);
    const dam = dogWith('F', { merle: ['m', 'm'] }, 8);
    const litter = puppies(sire, dam);

    const merles = litter.filter((g) => copies(g, 'merle', 'M') >= 1).length;
    expect(merles / litter.length).toBeCloseTo(0.5, 1);
  });
});

describe('every puppy is genetically well formed', () => {
  it('carries exactly two copies of every gene, drawn from its parents', () => {
    const sire = dogWith('M', {}, 11);
    const dam = dogWith('F', {}, 12);
    const litter = puppies(sire, dam, 40);

    expect(litter.length).toBeGreaterThan(80);
    for (const genotype of litter) {
      for (const locus of LOCI) {
        const pair = genotype[locus.key];
        expect(pair, `missing ${locus.key}`).toBeDefined();
        expect(pair).toHaveLength(2);

        // Every allele must be one this gene actually defines.
        const known = new Set(LOCUS_BY_KEY[locus.key].alleles.map((a) => a.code));
        for (const allele of pair) expect(known.has(allele), `${locus.key}: ${allele}`).toBe(true);
      }
    }
  });

  it('never invents an allele neither parent had, except by mutation', () => {
    // Both parents are homozygous black; no amount of breeding should produce
    // a chocolate puppy, because there is no chocolate copy anywhere to pass on.
    const sire = dogWith('M', { locusB: ['B', 'B'] }, 13);
    const dam = dogWith('F', { locusB: ['B', 'B'] }, 14);
    const litter = puppies(sire, dam, 200);

    const chocolate = litter.filter((g) => copies(g, 'locusB', 'b') > 0).length;
    // Mutation is deliberately possible but must be vanishingly rare.
    expect(chocolate / litter.length).toBeLessThan(0.01);
  });
});
