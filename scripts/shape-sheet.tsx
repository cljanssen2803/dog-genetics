/**
 * Renders the parametric dog at a set of real breed proportions into one
 * HTML sheet, so the geometry can be judged by eye rather than by hope.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/shape-sheet.tsx
 *   -> shape-sheet.html
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUR_STRENGTH, FUR_TILE, type DogShapeParams, buildDogShape } from '../src/ui/sprite2/dogShape';
import type { CoatKind } from '../src/engine/phenotype';

const here = dirname(fileURLToPath(import.meta.url));

const DEFAULTS: DogShapeParams = {
  weightLbs: 60, substance: 50, muzzle: 60, earSet: 40,
  tailSet: 50, legShortening: 0, structure: 75, coat: 'short',
};

/** Real breeds, described only in the numbers the genetics already has. */
const BREEDS: { name: string; p: Partial<DogShapeParams>; colour: string }[] = [
  { name: 'Greyhound', colour: '#9b8f84', p: { substance: 8, muzzle: 94, earSet: 28, tailSet: 16, structure: 92, coat: 'smooth' } },
  { name: 'Borzoi', colour: '#e4d9c6', p: { substance: 6, muzzle: 100, earSet: 40, tailSet: 14, structure: 88, coat: 'silky' } },
  { name: 'Whippet', colour: '#6e6358', p: { substance: 14, muzzle: 88, earSet: 34, tailSet: 20, structure: 88, coat: 'smooth' } },
  { name: 'Border Collie', colour: '#2f2a28', p: { substance: 40, muzzle: 72, earSet: 62, tailSet: 34, structure: 86, coat: 'doubleThick' } },
  { name: 'Labrador', colour: '#c89b55', p: { substance: 58, muzzle: 62, earSet: 18, tailSet: 54, structure: 80, coat: 'short' } },
  { name: 'Husky', colour: '#7d7670', p: { substance: 46, muzzle: 68, earSet: 96, tailSet: 90, structure: 86, coat: 'doubleThick' } },
  { name: 'Rottweiler', colour: '#262220', p: { substance: 76, muzzle: 46, earSet: 24, tailSet: 40, structure: 74, coat: 'smooth' } },
  { name: 'Mastiff', colour: '#b58f5d', p: { substance: 100, muzzle: 20, earSet: 18, tailSet: 30, structure: 48, coat: 'smooth' } },
  { name: 'Bulldog', colour: '#d8c3a5', p: { substance: 97, muzzle: 4, earSet: 32, tailSet: 8, structure: 26, weightLbs: 50, coat: 'smooth' } },
  { name: 'Dachshund', colour: '#7a3f22', p: { substance: 50, muzzle: 80, earSet: 6, tailSet: 44, structure: 62, weightLbs: 18, legShortening: 1, coat: 'smooth' } },
  { name: 'Corgi', colour: '#c9752f', p: { substance: 64, muzzle: 56, earSet: 97, tailSet: 26, structure: 62, weightLbs: 27, legShortening: 0.95, coat: 'doubleThick' } },
  { name: 'Poodle', colour: '#1f1c1b', p: { substance: 36, muzzle: 86, earSet: 12, tailSet: 72, structure: 86, coat: 'curly' } },
  { name: 'Afghan', colour: '#d9b06a', p: { substance: 18, muzzle: 96, earSet: 4, tailSet: 64, structure: 84, coat: 'long' } },
  { name: 'Chihuahua', colour: '#b98b4e', p: { substance: 34, muzzle: 40, earSet: 98, tailSet: 68, structure: 58, weightLbs: 5, coat: 'smooth' } },
  { name: 'Newfoundland', colour: '#1e1b1a', p: { substance: 88, muzzle: 50, earSet: 16, tailSet: 36, structure: 62, weightLbs: 140, coat: 'doubleThick' } },
  { name: 'Pug', colour: '#cdae7c', p: { substance: 84, muzzle: 2, earSet: 26, tailSet: 96, structure: 34, weightLbs: 16, coat: 'smooth' } },
];

let uid = 0;

function Dog({ params, colour, size }: { params: DogShapeParams; colour: string; size: number }) {
  const s = buildDogShape(params);
  const ink = '#2c2d5a';
  const id = `fur${uid++}`;
  const tile = FUR_TILE[params.coat];
  const strength = FUR_STRENGTH[params.coat];
  const all = `${s.body} ${s.legsNear.join(' ')} ${s.legsFar.join(' ')} ${s.tail} ${s.earNear}`;

  return (
    <svg viewBox={s.viewBox} width={size} height={size * 0.72}>
      <defs>
        {/* The grain is a neutral grey tile laid over the flat colour in
            multiply, clipped to the dog. The colour still comes from the
            genes; this only says what the surface is made of. */}
        <pattern id={`${id}p`} patternUnits="userSpaceOnUse" width={0.34} height={0.34}>
          <image href={`/sprites2/fur/${tile}.png`} width={0.34} height={0.34} preserveAspectRatio="none" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d={all} />
        </clipPath>
      </defs>

      <g stroke={ink} strokeWidth={0.015} strokeLinejoin="round" strokeLinecap="round">
        <g fill={colour} opacity={0.6}>
          {s.legsFar.map((d, i) => <path key={i} d={d} />)}
          <path d={s.earFar} />
        </g>
        <path d={s.tail} fill={colour} />
        <path d={s.body} fill={colour} />
        <g fill={colour}>{s.legsNear.map((d, i) => <path key={i} d={d} />)}</g>
        <path d={s.earNear} fill={colour} />
      </g>

      <g clipPath={`url(#${id}c)`} style={{ mixBlendMode: 'multiply' }} opacity={strength}>
        <rect x={-2} y={-3} width={8} height={6} fill={`url(#${id}p)`} />
      </g>

      <g stroke={ink} strokeWidth={0.015} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={s.body} />
        <path d={s.mouth} strokeWidth={0.012} />
      </g>
      <circle cx={s.eye[0]} cy={s.eye[1]} r={0.026} fill={ink} />
      <circle cx={s.nose[0]} cy={s.nose[1]} r={0.033} fill={ink} />
    </svg>
  );
}

const sheet = (
  <div style={{ font: '13px Inter, system-ui, sans-serif', color: '#2c2d5a', background: '#fffaf0', padding: 20 }}>
    <h1 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 22, margin: '0 0 2px' }}>
      Parametric dog — can the geometry reach real breeds?
    </h1>
    <p style={{ margin: '0 0 16px', color: '#585a86', maxWidth: '70ch' }}>
      No artwork. Each of these is the same code, given the numbers the genetics already works out
      for that breed: build, muzzle, ears, tail, leg length, soundness, weight, coat.
    </p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
      {BREEDS.map((b) => (
        <div key={b.name} style={{ background: '#fff', border: '2px solid #2c2d5a', borderRadius: 12, padding: 4, textAlign: 'center' }}>
          <Dog params={{ ...DEFAULTS, ...b.p }} colour={b.colour} size={210} />
          <div style={{ fontSize: 11.5, fontWeight: 600, paddingBottom: 2 }}>{b.name}</div>
        </div>
      ))}
    </div>

    <h2 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 17, margin: '22px 0 2px' }}>
      Build, from racy to cobby, in ten steps
    </h2>
    <p style={{ margin: '0 0 10px', color: '#585a86' }}>
      The trait the old system draws with two pictures.
    </p>
    <div style={{ display: 'flex', gap: 2, background: '#fff', border: '2px solid #2c2d5a', borderRadius: 12, padding: 6 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <Dog key={i} params={{ ...DEFAULTS, substance: i * 11 }} colour="#b5793f" size={118} />
      ))}
    </div>

    <h2 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 17, margin: '22px 0 2px' }}>
      One litter
    </h2>
    <p style={{ margin: '0 0 10px', color: '#585a86' }}>
      Eight puppies a few points apart, the spread a real litter has.
    </p>
    <div style={{ display: 'flex', gap: 2, background: '#fff', border: '2px solid #2c2d5a', borderRadius: 12, padding: 6 }}>
      {Array.from({ length: 8 }, (_, i) => (
        <Dog
          key={i}
          params={{ ...DEFAULTS, substance: 38 + i * 4, muzzle: 52 + i * 3, tailSet: 40 + i * 4, structure: 68 + i * 2 }}
          colour="#b5793f"
          size={145}
        />
      ))}
    </div>
  </div>
);

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Parametric dog</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..800&family=Inter:wght@400..700&display=swap" rel="stylesheet">
</head><body style="margin:0">${renderToStaticMarkup(sheet)}</body></html>`;

writeFileSync(join(here, '..', 'shape-sheet.html'), html);
console.log('wrote shape-sheet.html');
