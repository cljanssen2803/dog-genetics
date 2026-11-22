/**
 * Does one white-spotting pattern land correctly on every body?
 *
 * The marking masks are a single drawing of a generic dog, stretched onto
 * whichever body the dog actually has. That was fine when every body was
 * roughly the same shape. The set now runs from a greyhound at 1.67 body
 * lengths to a dachshund at 2.96, so this renders the SAME dog - same genes,
 * same colour, same amount of white - forced onto very different bodies, and
 * the only thing that changes between the pictures is the body underneath.
 *
 * If the markings are sound, the white sits on feet, chest and muzzle in all
 * of them. Where it does not, that is the thing to fix.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/mark-sheet.tsx
 *   -> public/mark-sheet.html, served at /mark-sheet.html
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DogSprite } from '../src/ui/DogSprite';
import { createFounder } from '../src/engine/dog';
import { Rng } from '../src/engine/rng';
import { resolveColor } from '../src/engine/phenotype';
import type { Silhouette } from '../src/engine/phenotype';

const here = dirname(fileURLToPath(import.meta.url));

/** The bodies that differ most, so a badly fitting mask has nowhere to hide. */
const BODIES: Silhouette[] = [
  'greyhound', 'sighthound', 'smooth', 'hound', 'pointer', 'shepherd',
  'heavy', 'bull', 'bully', 'wrinkle', 'spitz', 'terrier',
  'basset', 'lowSmooth', 'lowHeavy', 'lowWire', 'flatLong',
  'spaniel', 'long', 'silky', 'curly', 'corded', 'wire', 'double', 'plush',
];

/** Find a founder with roughly this much white, so each band can be judged. */
function dogWithWhite(low: number, high: number) {
  for (let seed = 1; seed < 4000; seed++) {
    const rng = new Rng(seed);
    const dog = createFounder(rng, { breedKey: 'borderCollie', sex: 'F', name: 'Test', bornYear: 0 });
    const c = resolveColor(dog.genotype);
    if (c.white >= low && c.white < high) return { dog, white: c.white };
  }
  return null;
}

const BANDS = [
  { label: 'Irish or collar white (under half)', range: [0.15, 0.45] as const },
  { label: 'Piebald (half to four fifths)', range: [0.5, 0.8] as const },
  { label: 'Extreme white (over four fifths)', range: [0.8, 1.01] as const },
];

const sections = BANDS.map((band) => {
  const found = dogWithWhite(band.range[0], band.range[1]);
  if (!found) return `<h2>${band.label}</h2><p>no founder found in this band</p>`;
  const row = BODIES.map((s) => `
    <figure>
      <div class="dog">${renderToStaticMarkup(
        <DogSprite dog={found.dog} size={190} framed={false} force={{ silhouette: s }} />,
      )}</div>
      <figcaption>${s}</figcaption>
    </figure>`).join('');
  return `<h2>${band.label} <span>white ${(found.white * 100).toFixed(0)}%</span></h2><div class="grid">${row}</div>`;
}).join('\n');

const html = `<!doctype html><meta charset="utf-8"><title>Markings on every body</title>
<style>
 body{margin:0;padding:22px;background:#fffaf0;color:#2c2d5a;font:14px Inter,system-ui,sans-serif}
 h1{font:600 22px Georgia,serif;margin:0 0 4px}
 h2{font:600 16px Georgia,serif;margin:22px 0 8px}
 h2 span{font:400 12px Inter,sans-serif;color:#696a8f}
 p.lead{margin:0 0 6px;color:#585a86;max-width:74ch}
 /* The component is written for Tailwind, which this standalone page does
    not load. Its layers are absolutely positioned inside a .relative box,
    so without this one rule every dog escapes its frame and the page looks
    empty. */
 .relative{position:relative}
 /* The sprite fades itself in when the body image loads, which needs React
    running. This page is static markup, so that never fires and every dog
    stays at zero opacity. Reveal just that one wrapper - not every layer,
    which would also wreck the deliberate part-opacities like merle at 0.9. */
 .dog > div > div[style*="transform-origin: 50% 88%"],
 .dog > div > div[style*="transform-origin:50% 88%"]{opacity:1 !important}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
 figure{margin:0;background:#fff;border:2px solid #2c2d5a;border-radius:12px;padding:4px;text-align:center}
 .dog{height:150px;display:flex;align-items:center;justify-content:center;overflow:hidden}
 figcaption{font-size:11.5px;font-weight:600}
</style>
<h1>One dog, every body</h1>
<p class="lead">Same genes, same colour, same amount of white in each row. Only the body changes.
If the white markings are sound they sit on feet, chest and muzzle in all of them.</p>
${sections}`;

// The component builds its URLs from import.meta.env.BASE_URL, which does not
// exist outside Vite, so it renders as the literal word "undefined".
writeFileSync(join(here, '..', 'public', 'mark-sheet.html'), html.replaceAll('undefinedsprites/', '/sprites/'));
console.log('wrote public/mark-sheet.html');
