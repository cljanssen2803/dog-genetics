/**
 * IS THE CONTENT WELL FORMED?
 *
 * The breed bank is 124 hand-written entries, each listing how common every
 * gene version is in that breed. A typo here does not crash anything — it
 * quietly produces wrong dogs forever. These checks are cheap and catch the
 * whole class of mistake.
 */

import { describe, expect, it } from 'vitest';
import { BREEDS, BREED_BY_KEY, DEFAULT_ALLELES, breedFamily } from './breeds';
import { LOCUS_BY_KEY } from './loci';
import { ALL_TRAITS } from './traits';

describe('the breed bank', () => {
  it('has no duplicate keys or names', () => {
    const keys = BREEDS.map((b) => b.key);
    const names = BREEDS.map((b) => b.name.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it('is reachable by key', () => {
    for (const breed of BREEDS) expect(BREED_BY_KEY[breed.key]).toBe(breed);
  });

  it('gives every breed a sane weight and spread', () => {
    for (const breed of BREEDS) {
      expect(breed.weight, breed.name).toBeGreaterThan(1);
      expect(breed.weight, breed.name).toBeLessThan(300);
      if (breed.weightSpread !== undefined) {
        expect(breed.weightSpread, breed.name).toBeGreaterThan(0);
        expect(breed.weightSpread, breed.name).toBeLessThan(1);
      }
    }
  });

  it('only names genes that exist, with versions that exist', () => {
    for (const breed of BREEDS) {
      for (const [locusKey, table] of Object.entries(breed.alleles ?? {})) {
        const locus = LOCUS_BY_KEY[locusKey];
        expect(locus, `${breed.name} names unknown gene "${locusKey}"`).toBeDefined();
        const known = new Set(locus.alleles.map((a) => a.code));
        for (const allele of Object.keys(table)) {
          expect(known.has(allele), `${breed.name}: ${locusKey} has no version "${allele}"`).toBe(true);
        }
      }
    }
  });

  it('gives gene frequencies that add up to one', () => {
    for (const breed of BREEDS) {
      for (const [locusKey, table] of Object.entries(breed.alleles ?? {})) {
        const total = Object.values(table).reduce((sum, n) => sum + n, 0);
        // Hand-written tables are allowed to be a rounding hair off, but a
        // table summing to 0.5 or 1.5 means a number was mistyped.
        expect(total, `${breed.name}: ${locusKey} frequencies add to ${total}`).toBeGreaterThan(0.97);
        expect(total, `${breed.name}: ${locusKey} frequencies add to ${total}`).toBeLessThan(1.03);
        for (const [allele, freq] of Object.entries(table)) {
          expect(freq, `${breed.name}: ${locusKey}/${allele}`).toBeGreaterThanOrEqual(0);
          expect(freq, `${breed.name}: ${locusKey}/${allele}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  /**
   * Disease genes that really are near-universal in one breed, with the
   * reason. Anything else above half the population is far more likely to be
   * a mistyped number than a real finding, so it has to be listed here on
   * purpose.
   */
  const FIXED_IN_BREED: Record<string, string> = {
    'Dalmatian:huu':
      'Hyperuricosuria sits right next to the spotting gene, so breeding for spots dragged it along. Essentially every Dalmatian has two copies.',
    'Shetland Sheepdog:cea':
      'Collie eye anomaly really does run through most of the breed; the blurb says so.',
    'Rough Collie:cea':
      'Carrier rates for collie eye anomaly in Rough Collies genuinely sit around 70%.',
  };

  it('keeps disease frequencies plausible', () => {
    for (const breed of BREEDS) {
      for (const [locusKey, freq] of Object.entries(breed.diseases ?? {})) {
        const locus = LOCUS_BY_KEY[locusKey];
        expect(locus, `${breed.name} names unknown disease gene "${locusKey}"`).toBeDefined();
        expect(locus.category, `${locusKey} is not a disease gene`).toBe('disease');
        expect(freq, `${breed.name}: ${locusKey}`).toBeGreaterThanOrEqual(0);
        expect(freq, `${breed.name}: ${locusKey}`).toBeLessThanOrEqual(1);

        if (freq > 0.5 && !FIXED_IN_BREED[`${breed.name}:${locusKey}`]) {
          throw new Error(
            `${breed.name}: ${locusKey} is at ${freq}. If that is really true, add it to FIXED_IN_BREED with the reason; otherwise it is a typo.`,
          );
        }
      }
    }
  });

  it('only names traits that exist, on the 1-100 scale', () => {
    const known = new Set<string>(ALL_TRAITS);
    for (const breed of BREEDS) {
      for (const [trait, value] of Object.entries(breed.traits ?? {})) {
        expect(known.has(trait), `${breed.name} names unknown trait "${trait}"`).toBe(true);
        expect(trait, `${breed.name} sets size as a trait; use weight`).not.toBe('size');
        expect(value, `${breed.name}: ${trait}`).toBeGreaterThanOrEqual(0);
        expect(value, `${breed.name}: ${trait}`).toBeLessThanOrEqual(100);
      }
    }
  });

  it('gives every breed a group and a blurb', () => {
    for (const breed of BREEDS) {
      expect(breed.group, breed.name).toBeTruthy();
      expect(breedFamily(breed), breed.name).toBeTruthy();
      expect(breed.blurb?.length ?? 0, `${breed.name} has no blurb`).toBeGreaterThan(10);
    }
  });

  it('has a fallback frequency table for every gene a dog needs', () => {
    for (const [locusKey, table] of Object.entries(DEFAULT_ALLELES)) {
      const locus = LOCUS_BY_KEY[locusKey];
      expect(locus, `DEFAULT_ALLELES names unknown gene "${locusKey}"`).toBeDefined();
      const total = Object.values(table).reduce((sum, n) => sum + n, 0);
      expect(total, `DEFAULT_ALLELES: ${locusKey}`).toBeCloseTo(1, 1);
    }
  });
});
