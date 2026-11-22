/**
 * HOW MUCH OF A DOG CAN YOU ACTUALLY SEE?
 *
 * The sprite is assembled from a handful of decisions: which of the ~35 body
 * drawings to use, which ears, which tail, which coat, which colour. Every
 * other number the genetics works out either scales the whole image or does
 * nothing at all.
 *
 * This walks each trait across its full range, holding everything else still,
 * and counts how many visibly different dogs come out. A trait that produces
 * one distinct result is a trait you cannot see.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/sprite-fidelity.ts
 */

import { createFounder, type Dog } from '../src/engine/dog';
import { Rng } from '../src/engine/rng';
import { ALL_TRAITS, type PolyTrait, TRAITS, sizeToPounds, poundsToSize } from '../src/engine/traits';
import { resolveCoat, resolveColor, resolveEars, resolveSilhouette, resolveTail, legShortening } from '../src/engine/phenotype';
import { copies } from '../src/engine/loci';

/** Everything the drawing is decided by, as one string. */
function renderKey(dog: Dog): string {
  const lbs = sizeToPounds(dog.observed.size);
  const coat = resolveCoat(dog.genotype, lbs);
  const body = resolveSilhouette(
    coat,
    dog.observed.substance,
    dog.observed.muzzle,
    dog.observed.earSet,
    lbs,
    copies(dog.genotype, 'chondro', 'Cd'),
    dog.observed.tailSet,
  );
  const colour = resolveColor(dog.genotype);
  return [
    body,
    resolveEars(dog.observed.earSet),
    resolveTail(dog.genotype, dog.observed.tailSet, dog.observed.muzzle, coat.kind, lbs),
    coat.kind,
    colour.name,
    colour.eyeName,
    // Size scales the whole picture, so round it to something a player could
    // actually tell apart side by side.
    `scale${Math.round(Math.sqrt(lbs))}`,
    `legs${legShortening(dog.genotype) > 0 ? 'short' : 'normal'}`,
  ].join('|');
}

const base = () =>
  createFounder(new Rng(12345), {
    breedKey: 'labrador',
    sex: 'M',
    name: 'Subject',
    currentMonth: 0,
    ageMonths: 36,
    wildcards: false,
  });

console.log('Walking each trait from 0 to 100, everything else held still.\n');
console.log('trait              range seen   distinct sprites');

const invisible: string[] = [];
const coarse: { trait: string; steps: number }[] = [];

for (const trait of ALL_TRAITS) {
  const seen = new Set<string>();
  const STEPS = 101;
  for (let i = 0; i < STEPS; i++) {
    const dog = base();
    const value = (i / (STEPS - 1)) * 100;
    // Size is stored on a log scale; walk it across a real weight range.
    dog.observed[trait] = trait === 'size' ? poundsToSize(3 + (i / (STEPS - 1)) * 157) : value;
    seen.add(renderKey(dog));
  }
  const label = TRAITS[trait].label.padEnd(22);
  console.log(`${label}0-100        ${String(seen.size).padStart(3)}`);
  if (seen.size === 1) invisible.push(TRAITS[trait].label);
  else if (seen.size <= 6) coarse.push({ trait: TRAITS[trait].label, steps: seen.size });
}

console.log('\n--- what this means ---');
console.log(`\n${invisible.length} of ${ALL_TRAITS.length} traits change nothing at all on screen:`);
for (const t of invisible) console.log(`   ${t}`);

console.log(`\n${coarse.length} more are visible only in a handful of steps:`);
for (const c of coarse) console.log(`   ${c.trait}: ${c.steps} distinct looks across the whole range`);

// How often do two dogs of the same breed draw identically?
console.log('\n--- littermates ---');
for (const breedKey of ['labrador', 'borderCollie', 'greatDane', 'chihuahua']) {
  const keys = new Set<string>();
  const bodies = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const dog = createFounder(new Rng(i * 101 + 7), {
      breedKey,
      sex: i % 2 ? 'M' : 'F',
      name: `d${i}`,
      currentMonth: 0,
      ageMonths: 36,
    });
    keys.add(renderKey(dog));
    const lbs = sizeToPounds(dog.observed.size);
    bodies.add(
      resolveSilhouette(
        resolveCoat(dog.genotype, lbs),
        dog.observed.substance,
        dog.observed.muzzle,
        dog.observed.earSet,
        lbs,
        copies(dog.genotype, 'chondro', 'Cd'),
        dog.observed.tailSet,
      ),
    );
  }
  console.log(`${breedKey.padEnd(14)} 40 dogs -> ${String(keys.size).padStart(2)} distinct sprites, ${bodies.size} distinct body drawings`);
}
