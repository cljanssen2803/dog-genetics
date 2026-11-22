/**
 * One dog, big, plus the same dog at the sizes it actually appears at in the
 * game. A sprite that looks fine at 400px and turns to mush at 54px is no
 * use, and 54px is where most dogs in this game are seen.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/shape-preview.tsx
 *   -> shape-preview.html
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUR_STRENGTH, FUR_TILE, type DogShapeParams, buildDogShape } from '../src/ui/sprite2/dogShape';

const here = dirname(fileURLToPath(import.meta.url));

const DEFAULTS: DogShapeParams = {
  weightLbs: 60, substance: 50, muzzle: 60, earSet: 40,
  tailSet: 50, legShortening: 0, structure: 75, coat: 'short',
};

let uid = 0;

function Dog({ params, colour, size }: { params: DogShapeParams; colour: string; size: number }) {
  const s = buildDogShape(params);
  const ink = '#2c2d5a';
  const id = `f${uid++}`;
  const all = `${s.body} ${s.legsNear.join(' ')} ${s.legsFar.join(' ')} ${s.tail} ${s.earNear}`;
  // The ink line has to stay readable at 54px, so it thickens as the dog
  // shrinks rather than scaling with it.
  const line = 0.013 * Math.max(1, 150 / size);

  return (
    <svg viewBox={s.viewBox} width={size} height={size * 0.72}>
      <defs>
        <pattern id={`${id}p`} patternUnits="userSpaceOnUse" width={0.34} height={0.34}>
          <image href={`/sprites2/fur/${FUR_TILE[params.coat]}.png`} width={0.34} height={0.34} preserveAspectRatio="none" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d={all} />
        </clipPath>
        {/* A soft shadow under the belly, so the dog sits on the ground
            instead of floating like a sticker. */}
        <radialGradient id={`${id}s`}>
          <stop offset="0%" stopColor="#2c2d5a" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#2c2d5a" stopOpacity={0} />
        </radialGradient>
      </defs>

      <ellipse cx={0.6} cy={0.01} rx={0.85} ry={0.07} fill={`url(#${id}s)`} />

      <g stroke={ink} strokeWidth={line} strokeLinejoin="round" strokeLinecap="round">
        <g fill={colour} opacity={0.6}>
          {s.legsFar.map((d, i) => <path key={i} d={d} />)}
          <path d={s.earFar} />
        </g>
        <path d={s.tail} fill={colour} />
        <path d={s.body} fill={colour} />
        <g fill={colour}>{s.legsNear.map((d, i) => <path key={i} d={d} />)}</g>
        <path d={s.earNear} fill={colour} />
      </g>

      <g clipPath={`url(#${id}c)`} style={{ mixBlendMode: 'multiply' }} opacity={FUR_STRENGTH[params.coat]}>
        <rect x={-2} y={-3} width={8} height={6} fill={`url(#${id}p)`} />
      </g>

      <g stroke={ink} strokeWidth={line} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={s.body} />
        <path d={s.mouth} strokeWidth={line * 0.8} />
      </g>
      <circle cx={s.eye[0]} cy={s.eye[1]} r={0.026} fill={ink} />
      <circle cx={s.nose[0]} cy={s.nose[1]} r={0.033} fill={ink} />
    </svg>
  );
}

const LAB: DogShapeParams = { ...DEFAULTS, substance: 58, muzzle: 62, earSet: 18, tailSet: 54, structure: 80, coat: 'short' };
const COLLIE: DogShapeParams = { ...DEFAULTS, substance: 42, muzzle: 72, earSet: 60, tailSet: 34, structure: 86, coat: 'doubleThick' };
const TERRIER: DogShapeParams = { ...DEFAULTS, substance: 60, muzzle: 58, earSet: 50, tailSet: 62, structure: 72, weightLbs: 16, coat: 'wire' };

/** The sizes dogs are actually drawn at in the game. */
const IN_GAME = [
  { px: 130, where: 'puppy card' },
  { px: 84, where: 'kennel list' },
  { px: 64, where: 'heart dog' },
  { px: 54, where: 'litter row' },
];

const page = (
  <div style={{ font: '14px Inter, system-ui, sans-serif', color: '#2c2d5a', background: '#fffaf0', padding: 24 }}>
    <h1 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 24, margin: '0 0 2px' }}>What a dog looks like right now</h1>
    <p style={{ margin: '0 0 18px', color: '#585a86', maxWidth: '64ch' }}>
      Geometry from the genes, furnishings per coat, fur grain from the processed swatches. No
      artwork of a dog anywhere — the only images involved are twelve tiles of grey texture.
    </p>

    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 26 }}>
      {[
        { p: LAB, c: '#c08a46', n: 'Short coat, moderate build' },
        { p: COLLIE, c: '#3b332e', n: 'Thick double coat, ruff and plume' },
        { p: TERRIER, c: '#b08a52', n: 'Wire coat, brows and beard' },
      ].map((d) => (
        <div key={d.n} style={{ background: '#fff', border: '2px solid #2c2d5a', borderRadius: 16, padding: 10, textAlign: 'center' }}>
          <Dog params={d.p} colour={d.c} size={330} />
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{d.n}</div>
        </div>
      ))}
    </div>

    <h2 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 18, margin: '0 0 2px' }}>
      At the sizes the game actually draws them
    </h2>
    <p style={{ margin: '0 0 12px', color: '#585a86' }}>
      This is the test that matters. Most dogs in the game are seen at 54 to 84 pixels.
    </p>
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-end', background: '#fff', border: '2px solid #2c2d5a', borderRadius: 16, padding: 14 }}>
      {IN_GAME.map((g) => (
        <div key={g.px} style={{ textAlign: 'center' }}>
          <Dog params={LAB} colour="#c08a46" size={g.px} />
          <div style={{ fontSize: 11, color: '#696a8f' }}>{g.px}px · {g.where}</div>
        </div>
      ))}
      {IN_GAME.map((g) => (
        <div key={`c${g.px}`} style={{ textAlign: 'center' }}>
          <Dog params={COLLIE} colour="#3b332e" size={g.px} />
          <div style={{ fontSize: 11, color: '#696a8f' }}>{g.px}px</div>
        </div>
      ))}
    </div>
  </div>
);

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Dog preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..800&family=Inter:wght@400..700&display=swap" rel="stylesheet">
</head><body style="margin:0">${renderToStaticMarkup(page)}</body></html>`;

writeFileSync(join(here, '..', 'shape-preview.html'), html);
console.log('wrote shape-preview.html');
