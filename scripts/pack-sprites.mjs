/**
 * Packs the converted artwork into the set the game actually ships.
 *
 * Two jobs:
 *
 *   RENAME  the working folders are named for the artist's convenience
 *           (kit/tallHound.png). The renderer wants body-tallhound.webp.
 *
 *   SHRINK  the PNGs are 245 KB each, which is far too much for an app that
 *           has to work offline on a phone. WebP at quality 90 takes the set
 *           to about a sixth of that.
 *
 * Lossy WebP is safe here, and it was worth checking rather than assuming:
 * libwebp stores the alpha channel losslessly, so the cut-out that the whole
 * pipeline depends on survives bit for bit. Measured against the originals,
 * not one alpha pixel moves, and the grey shading inside the dog is off by
 * an average of 0.54 out of 255.
 *
 *   node scripts/pack-sprites.mjs  ->  public/sprites2/final/
 */
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'public', 'sprites2', 'final');
mkdirSync(OUT, { recursive: true });

// 95, not 90. The game draws a dog as large as 200 CSS pixels, which is 400
// real ones on a retina screen - barely half the sprite's own width, so the
// artwork is not downscaled nearly enough to hide compression. At 95 the
// worst pixel on the hardest texture in the set, the wire coat, is out by 6
// of 255, and the set still comes in at under a third of its PNG size.
const QUALITY = 95;

/** Where each kind of part comes from, and the prefix the renderer wants. */
const SOURCES = [
  { dir: 'kit', prefix: 'body' },
  // jowl and retriever were never redrawn for the kit; the earlier set has
  // good versions, so they are picked up from there.
  { dir: 'bodies-v3', prefix: 'body', only: ['jowl', 'retriever'] },
  { dir: 'ears', prefix: 'ear', skip: ['erect-alt', 'spaniel-alt'] },
  { dir: 'tails', prefix: 'tail' },
];

let total = 0;
let before = 0;
let count = 0;

for (const src of SOURCES) {
  const dir = join(process.cwd(), 'public', 'sprites2', src.dir);
  if (!existsSync(dir)) {
    console.log(`(no ${src.dir} folder, skipped)`);
    continue;
  }
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
    const stem = file.replace('.png', '');
    if (src.only && !src.only.includes(stem)) continue;
    if (src.skip && src.skip.includes(stem)) continue;
    // The renderer's filenames are all lower case.
    const out = join(OUT, `${src.prefix}-${stem.toLowerCase()}.webp`);
    execFileSync(
      ffmpeg,
      ['-nostdin', '-y', '-i', join(dir, file),
       '-c:v', 'libwebp', '-lossless', '0', '-quality', String(QUALITY), '-compression_level', '6',
       out],
      { stdio: 'pipe' },
    );
    before += statSync(join(dir, file)).size;
    total += statSync(out).size;
    count += 1;
  }
}

const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(`${count} sprites`);
console.log(`  before  ${mb(before)}`);
console.log(`  after   ${mb(total)}   (${((1 - total / before) * 100).toFixed(0)}% smaller)`);
