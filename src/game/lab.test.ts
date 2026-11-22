/**
 * EVERY TICKBOX HAS TO DO SOMETHING
 *
 * The Lab's features are the player's vocabulary for "what I want". Each one
 * has to do two separate jobs: change the preview dog, and change the
 * project's goal. Three of them used to do only the first — ticking "Blue
 * eyes" drew a blue-eyed dog and then added precisely nothing to the goal, so
 * the thing the player had asked for was never scored, never advised on and
 * never celebrated. It looked completely normal on screen.
 *
 * This is the check that would have caught it.
 */

import { describe, expect, it } from 'vitest';
import { LAB_BY_KEY, LAB_FEATURES, blankDraft, buildDraft, buildStandard, toggleFeature } from './lab';
import { blankStandard, geneGoals, traitGoals } from '../engine/standard';
import { LOCUS_BY_KEY } from '../engine/loci';
import { ALL_TRAITS } from '../engine/traits';

describe('every Lab feature', () => {
  it('has a unique key and a label', () => {
    const keys = LAB_FEATURES.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const f of LAB_FEATURES) {
      expect(f.label?.length ?? 0, f.key).toBeGreaterThan(2);
      expect(f.gene?.length ?? 0, `${f.key} has no genetics explanation`).toBeGreaterThan(10);
      expect(f.recipe?.length ?? 0, `${f.key} has no "how to get it"`).toBeGreaterThan(10);
      expect(LAB_BY_KEY[f.key]).toBe(f);
    }
  });

  it('changes the preview dog when ticked', () => {
    for (const feature of LAB_FEATURES) {
      // Compared against a sibling choice where there is one, because a few
      // features match the default dog by coincidence — the blank preview is
      // already a medium dog, so "Medium" alone changes nothing visible.
      const sibling = feature.exclusive
        ? LAB_FEATURES.find((f) => f.key !== feature.key && f.exclusive === feature.exclusive)
        : undefined;
      const before = JSON.stringify(sibling ? buildDraft([sibling.key]) : blankDraft());
      const after = JSON.stringify(buildDraft([feature.key]));
      expect(
        after,
        `"${feature.label}" draws the same dog as ${sibling ? `"${sibling.label}"` : 'no feature at all'}`,
      ).not.toBe(before);
    }
  });

  it('changes the project goal when ticked', () => {
    for (const feature of LAB_FEATURES) {
      const before = JSON.stringify(blankStandard('x'));
      const after = JSON.stringify(buildStandard([feature.key], 'x'));
      expect(
        after,
        `"${feature.label}" adds nothing to the goal, so the player can never be scored on it`,
      ).not.toBe(before);
    }
  });

  it('only points at features that exist', () => {
    for (const f of LAB_FEATURES) {
      for (const need of f.requires ?? []) {
        expect(LAB_BY_KEY[need], `${f.key} requires unknown feature "${need}"`).toBeDefined();
      }
      for (const clash of f.conflicts ?? []) {
        expect(LAB_BY_KEY[clash.key], `${f.key} conflicts with unknown feature "${clash.key}"`).toBeDefined();
        expect(clash.why?.length ?? 0, `${f.key} vs ${clash.key} has no reason`).toBeGreaterThan(5);
      }
    }
  });

  it('builds a goal that only names real genes and traits', () => {
    const standard = buildStandard(LAB_FEATURES.map((f) => f.key), 'everything');
    const knownTraits = new Set<string>(ALL_TRAITS);

    for (const goal of traitGoals(standard)) {
      expect(knownTraits.has(goal.trait), `goal names unknown trait "${goal.trait}"`).toBe(true);
    }
    for (const gene of geneGoals(standard)) {
      const locus = LOCUS_BY_KEY[gene.locus];
      expect(locus, `gene goal names unknown gene "${gene.locus}"`).toBeDefined();
      const known = new Set(locus.alleles.map((a) => a.code));
      expect(known.has(gene.allele), `${gene.locus} has no version "${gene.allele}"`).toBe(true);
      expect([1, 2]).toContain(gene.needed);
      expect(gene.label.length).toBeGreaterThan(2);
    }
  });
});

describe('ticking features', () => {
  it('turns off whatever the new choice rules out', () => {
    // Two sizes cannot both be true; picking the second drops the first.
    const first = toggleFeature([], 'sizeS');
    expect(first.selected).toEqual(['sizeS']);
    const second = toggleFeature(first.selected, 'sizeL');
    expect(second.selected).toEqual(['sizeL']);
  });

  it('removes a feature when it is ticked twice', () => {
    const on = toggleFeature([], 'merle');
    const off = toggleFeature(on.selected, 'merle');
    expect(off.selected).not.toContain('merle');
  });

  it('explains itself whenever it changes something the player did not touch', () => {
    // Ticking a feature that conflicts with one already on must say why.
    for (const feature of LAB_FEATURES) {
      for (const clash of feature.conflicts ?? []) {
        const result = toggleFeature([clash.key], feature.key);
        expect(result.selected).toContain(feature.key);
        expect(result.selected, `${feature.key} silently left ${clash.key} on`).not.toContain(clash.key);
        expect(result.notes.length, `${feature.key} dropped ${clash.key} without saying why`).toBeGreaterThan(0);
      }
    }
  });

  it('pulls in anything a feature cannot exist without', () => {
    for (const feature of LAB_FEATURES) {
      if (!feature.requires?.length) continue;
      const result = toggleFeature([], feature.key);
      for (const need of feature.requires) {
        expect(result.selected, `${feature.key} needs ${need} but did not add it`).toContain(need);
      }
    }
  });
});
