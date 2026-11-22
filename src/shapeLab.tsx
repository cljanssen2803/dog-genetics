/**
 * A bench for the parametric dog. Sliders for the real traits, the dog
 * redrawn as they move, and a row of real breeds for comparison.
 *
 * Open http://localhost:5176/shape-lab.html while the dev server is running.
 * This is a prototype, not part of the game.
 */

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { type DogShapeParams, buildDogShape } from './ui/sprite2/dogShape';
import type { CoatKind } from './engine/phenotype';
import { BREEDS } from './engine/breeds';

const COATS: CoatKind[] = [
  'smooth', 'short', 'silky', 'long', 'doubleThick', 'wire', 'wavyFurnished', 'curly', 'corded', 'hairless',
];

function Dog({ params, size = 260, colour = '#b5793f' }: { params: DogShapeParams; size?: number; colour?: string }) {
  const shape = buildDogShape(params);
  const ink = '#2c2d5a';
  const shade = 'rgba(0,0,0,0.18)';
  return (
    <svg viewBox={shape.viewBox} width={size} height={size * 0.78} style={{ overflow: 'visible' }}>
      {/* The far legs sit behind the body and are knocked back, which is all
          the depth a side view needs. */}
      {/* The far side of the dog is knocked back, which is all the depth a
          side view needs. */}
      <g stroke={ink} strokeWidth={0.014} strokeLinejoin="round" strokeLinecap="round">
        <g fill={colour} opacity={0.62}>
          {shape.legsFar.map((d, i) => (
            <path key={i} d={d} />
          ))}
          <path d={shape.earFar} />
        </g>
        <path d={shape.tail} fill={colour} />
        <path d={shape.body} fill={colour} />
        <g fill={colour}>
          {shape.legsNear.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <path d={shape.earNear} fill={colour} />
        <path d={shape.chestShade} fill="none" stroke={shade} strokeWidth={0.05} strokeLinecap="round" opacity={0.5} />
        <path d={shape.mouth} fill="none" strokeWidth={0.011} />
      </g>
      <circle cx={shape.eye[0]} cy={shape.eye[1]} r={0.026} fill={ink} />
      <circle cx={shape.eye[0] + 0.009} cy={shape.eye[1] - 0.009} r={0.008} fill="#fff" />
      <circle cx={shape.nose[0]} cy={shape.nose[1]} r={0.032} fill={ink} />
    </svg>
  );
}

const SLIDERS: { key: keyof DogShapeParams; label: string; min: number; max: number; step: number; note: string }[] = [
  { key: 'substance', label: 'Build', min: 0, max: 100, step: 1, note: 'racy → cobby' },
  { key: 'muzzle', label: 'Muzzle', min: 0, max: 100, step: 1, note: 'flat → long' },
  { key: 'earSet', label: 'Ears', min: 0, max: 100, step: 1, note: 'hanging → erect' },
  { key: 'tailSet', label: 'Tail', min: 0, max: 100, step: 1, note: 'clamped → curled over' },
  { key: 'structure', label: 'Soundness', min: 0, max: 100, step: 1, note: 'weak → sound' },
  { key: 'legShortening', label: 'Short legs', min: 0, max: 1, step: 0.01, note: 'the dwarfism gene' },
  { key: 'weightLbs', label: 'Weight', min: 3, max: 160, step: 1, note: 'lb' },
];

/** A few real breeds, to see whether the geometry can reach them. */
const PRESETS: { name: string; p: Partial<DogShapeParams> }[] = [
  { name: 'Greyhound', p: { substance: 12, muzzle: 92, earSet: 30, tailSet: 18, structure: 90, weightLbs: 68, coat: 'smooth' } },
  { name: 'Labrador', p: { substance: 58, muzzle: 62, earSet: 22, tailSet: 52, structure: 78, weightLbs: 70, coat: 'short' } },
  { name: 'Bulldog', p: { substance: 96, muzzle: 6, earSet: 34, tailSet: 10, structure: 30, weightLbs: 50, coat: 'smooth' } },
  { name: 'Dachshund', p: { substance: 52, muzzle: 78, earSet: 8, tailSet: 46, structure: 60, weightLbs: 18, coat: 'smooth', legShortening: 1 } },
  { name: 'Husky', p: { substance: 48, muzzle: 66, earSet: 94, tailSet: 88, structure: 86, weightLbs: 52, coat: 'doubleThick' } },
  { name: 'Borzoi', p: { substance: 8, muzzle: 100, earSet: 42, tailSet: 14, structure: 88, weightLbs: 85, coat: 'silky' } },
  { name: 'Mastiff', p: { substance: 100, muzzle: 22, earSet: 20, tailSet: 32, structure: 50, weightLbs: 150, coat: 'smooth' } },
  { name: 'Poodle', p: { substance: 38, muzzle: 84, earSet: 14, tailSet: 70, structure: 84, weightLbs: 55, coat: 'curly' } },
  { name: 'Corgi', p: { substance: 66, muzzle: 56, earSet: 96, tailSet: 30, structure: 62, weightLbs: 27, coat: 'doubleThick', legShortening: 0.95 } },
  { name: 'Afghan', p: { substance: 20, muzzle: 94, earSet: 6, tailSet: 62, structure: 82, weightLbs: 58, coat: 'long' } },
];

const DEFAULTS: DogShapeParams = {
  weightLbs: 60,
  substance: 50,
  muzzle: 60,
  earSet: 40,
  tailSet: 50,
  legShortening: 0,
  structure: 75,
  coat: 'short',
};

function Lab() {
  const [params, setParams] = useState<DogShapeParams>(DEFAULTS);
  const set = (k: keyof DogShapeParams, v: number | string) => setParams((s) => ({ ...s, [k]: v }));

  return (
    <div style={{ font: '14px Inter, system-ui, sans-serif', color: '#2c2d5a', background: '#fffaf0', minHeight: '100vh', padding: 24 }}>
      <h1 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 26, margin: '0 0 4px' }}>Parametric dog</h1>
      <p style={{ margin: '0 0 20px', maxWidth: '62ch', lineHeight: 1.5, color: '#585a86' }}>
        The outline is computed from the numbers, not chosen from a shelf. Drag anything and the dog
        changes continuously — no jumps, no buckets, no two dogs sharing a picture.
      </p>

      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ background: '#fff', border: '2px solid #2c2d5a', borderRadius: 18, padding: 16 }}>
          <Dog params={params} size={420} />
        </div>

        <div style={{ minWidth: 280 }}>
          {SLIDERS.map((s) => (
            <label key={s.key} style={{ display: 'block', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
                <span>{s.label}</span>
                <span style={{ color: '#696a8f', fontWeight: 400 }}>
                  {String(params[s.key])} <span style={{ opacity: 0.7 }}>{s.note}</span>
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={params[s.key] as number}
                onChange={(e) => set(s.key, Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </label>
          ))}
          <label style={{ display: 'block', marginTop: 8 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Coat</div>
            <select value={params.coat} onChange={(e) => set('coat', e.target.value)} style={{ width: '100%', padding: 6 }}>
              {COATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <h2 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 19, margin: '32px 0 4px' }}>
        Can it reach real breeds?
      </h2>
      <p style={{ margin: '0 0 14px', color: '#585a86' }}>
        The same geometry, with the numbers a real breed would have. Click one to load it.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => setParams({ ...DEFAULTS, ...preset.p })}
            style={{
              background: '#fff', border: '2px solid #2c2d5a', borderRadius: 14, padding: 8,
              cursor: 'pointer', width: 200, textAlign: 'center',
            }}
          >
            <Dog params={{ ...DEFAULTS, ...preset.p }} size={180} />
            <div style={{ fontSize: 12.5, fontWeight: 600 }}>{preset.name}</div>
          </button>
        ))}
      </div>

      <h2 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: 19, margin: '32px 0 4px' }}>
        Littermates
      </h2>
      <p style={{ margin: '0 0 14px', color: '#585a86' }}>
        Eight dogs a few points apart on build and muzzle — the kind of spread one litter actually
        has. Under the old system most of these would be the same picture.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Dog
            key={i}
            params={{
              ...params,
              substance: Math.max(0, Math.min(100, params.substance - 14 + i * 4)),
              muzzle: Math.max(0, Math.min(100, params.muzzle - 10 + i * 3)),
              tailSet: Math.max(0, Math.min(100, params.tailSet - 8 + i * 2.5)),
            }}
            size={150}
          />
        ))}
      </div>
      <p style={{ marginTop: 26, fontSize: 12, color: '#696a8f' }}>
        {BREEDS.length} breeds in the bank; this page draws none of their artwork.
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
);
