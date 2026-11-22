/**
 * Measures the reference illustrations in art-in/ so the parametric geometry
 * can be calibrated against drawn anatomy instead of my guesses.
 *
 * Each image is a dog in side profile on a plain pale background, so finding
 * the dog is just "everything darker than the paper". From that silhouette
 * we can read off the proportions a breed standard would quote: height at
 * the withers, depth of chest, length of body, length of leg.
 *
 *   node scripts/measure-refs.mjs
 */

import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const IN = join(process.cwd(), 'art-in');
const TMP = join(process.cwd(), 'art-in', '.tmp');
if (!existsSync(IN)) throw new Error('no art-in/ folder');
mkdirSync(TMP, { recursive: true });

const W = 480; // everything resampled to a common width

/** Decode one image to a greyscale pixel grid. */
function load(file) {
  const raw = join(TMP, 'f.gray');
  // Fixed width, height follows the aspect ratio; -2 keeps it even.
  execFileSync(ffmpeg, ['-y', '-i', join(IN, file), '-vf', `scale=${W}:-2`, '-pix_fmt', 'gray', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const bytes = readFileSync(raw);
  const height = bytes.length / W;
  if (!Number.isInteger(height)) throw new Error(`${file}: odd buffer`);
  return { bytes, width: W, height };
}

/**
 * The paper is the commonest bright value; anything meaningfully darker is
 * the dog. A margin keeps the paper's own texture out of the silhouette.
 */
function silhouette({ bytes, width, height }) {
  const histogram = new Array(256).fill(0);
  for (const v of bytes) histogram[v] += 1;
  let paper = 0;
  for (let v = 200; v < 256; v++) if (histogram[v] > histogram[paper]) paper = v;
  const cut = paper - 14;

  /** For each column: the topmost and bottommost dog pixel. */
  const top = new Array(width).fill(-1);
  const bottom = new Array(width).fill(-1);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (bytes[y * width + x] < cut) {
        if (top[x] < 0) top[x] = y;
        bottom[x] = y;
      }
    }
  }
  return { top, bottom, height, width };
}

/**
 * Read the landmarks off the silhouette.
 *
 * The dog faces right and stands on the ground, so: the ground is the lowest
 * point of the feet; the withers are the high point of the back, which is
 * found by ignoring the front third of the dog where the head and ears are;
 * and the brisket is the lowest point of the body between the front and back
 * legs, which is where the belly line shows between them.
 */
function landmarks(sil) {
  const { top, bottom, width } = sil;
  const cols = [];
  for (let x = 0; x < width; x++) if (top[x] >= 0) cols.push(x);
  const left = cols[0];
  const right = cols[cols.length - 1];
  const span = right - left;

  const ground = Math.max(...cols.map((x) => bottom[x]));

  // Withers: highest back point, looking only at the rear two-thirds so the
  // head and ears cannot win.
  let withersY = Infinity;
  let withersX = left;
  for (let x = left; x < left + span * 0.66; x++) {
    if (top[x] >= 0 && top[x] < withersY) {
      withersY = top[x];
      withersX = x;
    }
  }

  // The belly: between the elbow and the stifle the underline is the body,
  // not a leg. Take the highest underline point in the middle of the dog,
  // which is the tuck-up, and the lowest, which is the brisket.
  const withersHeight = ground - withersY;

  // Finding the belly is the fiddly part. Picking the lowest point between
  // the legs does not work: the far legs stop a little short of the ground,
  // so the "lowest point" is always a foot and every dog measures the same.
  //
  // The belly is instead the LONGEST flat run along the underline. It spans
  // most of the dog's length, while each leg is only a few columns wide, so
  // the most common underline height in the middle of the dog is the belly
  // and nothing else can outvote it.
  const midFrom = Math.round(left + span * 0.26);
  const midTo = Math.round(left + span * 0.68);
  const tally = new Map();
  for (let x = midFrom; x < midTo; x++) {
    if (bottom[x] < 0) continue;
    const bucket = Math.round(bottom[x] / 3) * 3;
    tally.set(bucket, (tally.get(bucket) ?? 0) + 1);
  }
  let brisketY = -Infinity;
  let best = 0;
  for (const [y, n] of tally) {
    if (n > best) {
      best = n;
      brisketY = y;
    }
  }
  if (!Number.isFinite(brisketY)) return null;

  // The tuck-up: how far the underline rises behind the brisket, measured
  // over the rear third of the body.
  let tuckY = brisketY;
  for (let x = Math.round(left + span * 0.42); x < midTo; x++) {
    if (bottom[x] < 0) continue;
    if (bottom[x] < tuckY && bottom[x] > withersY + withersHeight * 0.25) tuckY = bottom[x];
  }
  return {
    span,
    withersHeight,
    chestDepth: (brisketY - withersY) / withersHeight,
    legLength: (ground - brisketY) / withersHeight,
    tuckUp: (brisketY - tuckY) / withersHeight,
    bodyLength: span / withersHeight,
    withersAt: (withersX - left) / span,
  };
}

const files = readdirSync(IN).filter((f) => /\.(webp|png|jpg|jpeg)$/i.test(f)).sort();
console.log('All ratios are in withers heights — one unit is the height at the shoulder.\n');
console.log('reference                       bodyLen  chest  leg   tuck');
const rows = [];
for (const file of files) {
  try {
    const m = landmarks(silhouette(load(file)));
    if (!m) {
      console.log(`${file.padEnd(30)} no clear belly line found`);
      continue;
    }
    rows.push({ file, ...m });
    console.log(
      `${file.replace(/\.\w+$/, '').padEnd(30)} ${m.bodyLength.toFixed(2).padStart(6)}  ${m.chestDepth
        .toFixed(2)
        .padStart(5)}  ${m.legLength.toFixed(2).padStart(4)}  ${m.tuckUp.toFixed(2).padStart(4)}`,
    );
  } catch (err) {
    console.log(`${file.padEnd(30)} could not be read: ${String(err).slice(0, 60)}`);
  }
}

console.log('\nNote: bodyLen here is the whole drawing nose-to-tail, not');
console.log('shoulder-to-buttock, so it is longer than a breed standard would quote.');

rmSync(TMP, { recursive: true, force: true });
