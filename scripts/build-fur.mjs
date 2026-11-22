/**
 * Turns the reference fur photographs into something the game can paint with.
 *
 * The swatches that come out of an image generator are photographs: full
 * colour, lit from one side, with large-scale structure (a swirl here, a
 * parting there) and no hope of tiling. Dropped straight onto a flat
 * field-guide dog they would look like a photograph glued to a drawing.
 *
 * Four things fix that, and all four have to happen:
 *
 *   GREY      the colour comes from the dog's genes, not from the swatch
 *   HIGH-PASS subtract a heavy blur, which throws away the lighting and the
 *             large-scale structure and keeps only the grain of the hair
 *   MIRROR    a tile that is a mirror of itself cannot have a visible seam
 *   SOFTEN    pull the contrast right down, because this is an overlay on
 *             top of flat colour, not the colour itself
 *
 * What comes out is a neutral grey grain that reads as "wiry" or "curly"
 * without bringing a photograph's lighting with it.
 *
 *   node scripts/build-fur.mjs   ->  public/sprites2/fur/*.png
 */

import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const IN = join(process.cwd(), 'art-in', 'Fur Textures');
const OUT = join(process.cwd(), 'public', 'sprites2', 'fur');
const TMP = join(process.cwd(), 'art-in', '.furtmp');
if (!existsSync(IN)) throw new Error('no art-in/Fur Textures folder');
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const SIZE = 320; // the swatches arrive at this size
const TILE = 256; // what we write out

/** A separable box blur, run three times, which is close enough to Gaussian. */
function blur(src, w, h, radius) {
  let a = Float32Array.from(src);
  let b = new Float32Array(src.length);
  for (let pass = 0; pass < 3; pass++) {
    // Horizontal.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let n = 0;
        for (let d = -radius; d <= radius; d++) {
          const xx = x + d;
          if (xx < 0 || xx >= w) continue;
          sum += a[y * w + xx];
          n += 1;
        }
        b[y * w + x] = sum / n;
      }
    }
    // Vertical.
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        let sum = 0;
        let n = 0;
        for (let d = -radius; d <= radius; d++) {
          const yy = y + d;
          if (yy < 0 || yy >= h) continue;
          sum += b[yy * w + x];
          n += 1;
        }
        a[y * w + x] = sum / n;
      }
    }
  }
  return a;
}

const files = readdirSync(IN).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
console.log(`${files.length} swatches\n`);
console.log('texture            contrast kept');

for (const file of files) {
  const raw = join(TMP, 'in.gray');
  execFileSync(ffmpeg, ['-y', '-i', join(IN, file), '-vf', `scale=${SIZE}:${SIZE}`, '-pix_fmt', 'gray', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const src = readFileSync(raw);

  // High-pass: whatever survives subtracting a heavy blur is the hair itself.
  const low = blur(src, SIZE, SIZE, 14);
  const detail = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) detail[i] = src[i] - low[i];

  // Normalise so every coat type ends up with comparable strength, then pull
  // the contrast down hard: this is a whisper over flat colour.
  let peak = 0;
  for (const v of detail) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 1 ? 52 / peak : 0;
  const flat = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i++) {
    flat[i] = Math.max(0, Math.min(255, Math.round(128 + detail[i] * gain)));
  }

  // Mirror into a tile that cannot seam, then let ffmpeg scale it down.
  const big = new Uint8Array(SIZE * 2 * SIZE * 2);
  const W = SIZE * 2;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const v = flat[y * SIZE + x];
      big[y * W + x] = v;
      big[y * W + (W - 1 - x)] = v;
      big[(W - 1 - y) * W + x] = v;
      big[(W - 1 - y) * W + (W - 1 - x)] = v;
    }
  }

  const mirrored = join(TMP, 'out.gray');
  writeFileSync(mirrored, Buffer.from(big));
  const name = file.replace(/\.\w+$/, '.png');
  execFileSync(
    ffmpeg,
    ['-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${W}`, '-i', mirrored,
     '-vf', `scale=${TILE}:${TILE}`, join(OUT, name)],
    { stdio: 'pipe' },
  );

  console.log(`${file.replace(/\.\w+$/, '').padEnd(20)} ${(gain * peak).toFixed(0)}`);
}

rmSync(TMP, { recursive: true, force: true });
console.log(`\nwrote ${files.length} tiles to public/sprites2/fur/`);
