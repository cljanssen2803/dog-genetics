/** Does a colour wish now mean what it says? npx tsx --tsconfig tsconfig.app.json scripts/_colour.ts */
import { colourMatch } from '../src/engine/standard';

const cases: { wish: string; coat: string; eyes: string; want: string }[] = [
  { wish: 'blue eyes', coat: 'Blue merle', eyes: 'dark brown', want: 'MISS (the old bug: coat said blue)' },
  { wish: 'blue eyes', coat: 'Blue merle', eyes: 'blue', want: 'HIT' },
  { wish: 'merle with blue eyes', coat: 'Blue merle', eyes: 'dark brown', want: 'HALF' },
  { wish: 'merle with blue eyes', coat: 'Blue merle', eyes: 'blue', want: 'HIT' },
  { wish: 'chocolate and tan', coat: 'Chocolate with tan points', eyes: 'amber', want: 'HIT' },
  { wish: 'chocolate and tan', coat: 'Black', eyes: 'dark brown', want: 'MISS' },
  { wish: 'lilac', coat: 'Lilac and white', eyes: 'pale amber', want: 'HIT' },
  { wish: 'brindle', coat: 'Black', eyes: 'dark brown', want: 'MISS' },
  { wish: '', coat: 'Black', eyes: 'dark brown', want: 'HIT (no wish = nothing to miss)' },
  { wish: 'amber eyes', coat: 'Chocolate', eyes: 'amber', want: 'HIT' },
];

for (const c of cases) {
  const score = colourMatch(c.wish, { name: c.coat, eyeName: c.eyes });
  const verdict = score >= 0.7 ? 'HIT ' : score > 0 ? `${(score * 100).toFixed(0)}% ` : 'MISS';
  console.log(`${verdict.padEnd(6)} "${c.wish}" vs ${c.coat} / ${c.eyes} eyes   (expected ${c.want})`);
}
