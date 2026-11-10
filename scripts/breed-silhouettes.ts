/**
 * Prints the EXPECTED table for src/engine/silhouette.test.ts: the body, ears
 * and tail most founders of each breed are drawn with, as the rules stand
 * right now.
 *
 * Run it after deliberately changing a silhouette rule, LOOK at the breeds
 * the test says moved, and paste the new table in once you agree with them.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/breed-silhouettes.ts
 */

import { BREEDS } from '../src/engine/breeds';
import { createFounder } from '../src/engine/dog';
import { Rng } from '../src/engine/rng';
import { resolveCoat, resolveEars, resolveSilhouette, resolveTail } from '../src/engine/phenotype';
import { copies } from '../src/engine/loci';
import { sizeToPounds } from '../src/engine/traits';

const ROLLS = 24;

function commonest(breedKey: string) {
  const bodies = new Map<string, number>();
  const ears = new Map<string, number>();
  const tails = new Map<string, number>();

  for (let i = 0; i < ROLLS; i++) {
    const dog = createFounder(new Rng(i * 7919 + 13), {
      breedKey,
      sex: i % 2 ? 'M' : 'F',
      name: `s${i}`,
      currentMonth: 0,
      ageMonths: 36,
      wildcards: false,
    });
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
    const tally = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
    tally(bodies, body);
    tally(ears, resolveEars(dog.observed.earSet));
    tally(tails, resolveTail(dog.genotype, dog.observed.tailSet, dog.observed.muzzle, coat.kind, lbs));
  }

  const top = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1])[0];
  const [body, count] = top(bodies);
  return { body, share: count / ROLLS, ears: top(ears)[0], tail: top(tails)[0] };
}

const lines: string[] = [];
const wobbly: string[] = [];

for (const breed of [...BREEDS].sort((a, b) => a.key.localeCompare(b.key))) {
  const { body, share, ears, tail } = commonest(breed.key);
  lines.push(`  ${breed.key}: { body: '${body}', ears: '${ears}', tail: '${tail}' },`);
  if (share < 0.6) wobbly.push(`${breed.name}: "${body}" only ${Math.round(share * 100)}% of the time`);
}

console.log('const EXPECTED: Record<string, { body: string; ears: string; tail: string }> = {');
console.log(lines.join('\n'));
console.log('};');

if (wobbly.length) {
  console.error(`\n// ${wobbly.length} breeds sit on a rule boundary and vary dog to dog:`);
  for (const w of wobbly) console.error(`//   ${w}`);
}
