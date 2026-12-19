/**
 * Turns a square piece of icon artwork into the app's real icon set.
 *
 * Two things the artwork needs before it can be an icon:
 *
 *   THE WHITE SURROUND  the picture arrives as a rounded card sitting on a
 *       white page. Left alone, a phone with a dark home screen shows a
 *       white square with a card floating inside it. The white is found the
 *       same way the dog stencils find their background - flood fill in from
 *       the border - and repainted in the card's own colour, so the icon is
 *       a full square and the operating system rounds it itself.
 *
 *   A MASKABLE COPY     Android crops the maskable icon to a circle or a
 *       squircle and keeps only the middle ~80%. The artwork reaches almost
 *       to its own edges, so a straight copy loses the dog's nose and feet.
 *       The maskable version is the same picture shrunk inside a larger
 *       field of the background colour, so nothing important is in the part
 *       that gets cut away.
 *
 *   node scripts/make-app-icon.mjs <source image>
 */

import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.argv[2];
if (!SRC) throw new Error('usage: node scripts/make-app-icon.mjs <source image>');

const OUT = join(process.cwd(), 'public');
const TMP = join(process.cwd(), '.icontmp');
mkdirSync(TMP, { recursive: true });

/** Decode the artwork square, at a size big enough for every output. */
const N = 1024;
const raw = join(TMP, 'src.rgba');
execFileSync(ffmpeg, ['-nostdin', '-y', '-i', SRC, '-vf', `scale=${N}:${N}`, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw], {
  stdio: 'pipe',
});
const src = readFileSync(raw);
const at = (x, y) => (y * N + x) * 4;

/** Near-white and near-grey: the page the card was drawn on. */
function isPaper(i) {
  const r = src[i];
  const g = src[i + 1];
  const b = src[i + 2];
  const a = src[i + 3];
  if (a < 40) return true; // already transparent counts as outside
  const lo = Math.min(r, g, b);
  const hi = Math.max(r, g, b);
  return lo > 232 && hi - lo < 14;
}

/** Flood in from the border: only paper the outside world can reach. */
const outside = new Uint8Array(N * N);
{
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const p = y * N + x;
    if (outside[p] || !isPaper(p * 4)) return;
    outside[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < N; x++) {
    push(x, 0);
    push(x, N - 1);
  }
  for (let y = 0; y < N; y++) {
    push(0, y);
    push(N - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % N;
    const y = (p / N) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
}

/** The card's own background: the commonest colour just inside its edge. */
const tally = new Map();
for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    const p = y * N + x;
    if (outside[p]) continue;
    // Only look at pixels with outside within a few steps, i.e. the rim.
    let rim = false;
    for (let d = 1; d <= 6 && !rim; d++) {
      rim =
        (x - d >= 0 && outside[p - d]) ||
        (x + d < N && outside[p + d]) ||
        (y - d >= 0 && outside[p - d * N]) ||
        (y + d < N && outside[p + d * N]);
    }
    if (!rim) continue;
    const i = p * 4;
    // Round to a coarse grid so near-identical shades tally together.
    const key = `${src[i] >> 3},${src[i + 1] >> 3},${src[i + 2] >> 3}`;
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
}
let best = '';
let bestN = 0;
for (const [k, n] of tally) if (n > bestN) { bestN = n; best = k; }
const BG = best.split(',').map((v) => (Number(v) << 3) + 4);
console.log(`card colour  rgb(${BG.join(', ')})`);

/** Paint the outside away, so the icon is a solid square. */
const flat = Buffer.from(src);
let painted = 0;
for (let p = 0; p < N * N; p++) {
  if (!outside[p]) continue;
  const i = p * 4;
  flat[i] = BG[0];
  flat[i + 1] = BG[1];
  flat[i + 2] = BG[2];
  flat[i + 3] = 255;
  painted += 1;
}
console.log(`repainted    ${((painted / (N * N)) * 100).toFixed(1)}% of the square`);

const flatRaw = join(TMP, 'flat.rgba');
writeFileSync(flatRaw, flat);

function emit(name, size, inset = 0) {
  const inner = Math.round(size * (1 - inset * 2));
  const pad = Math.round((size - inner) / 2);
  const hex = BG.map((v) => v.toString(16).padStart(2, '0')).join('');
  execFileSync(
    ffmpeg,
    ['-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${N}x${N}`, '-i', flatRaw,
     '-vf', `scale=${inner}:${inner},pad=${size}:${size}:${pad}:${pad}:color=0x${hex}ff`,
     '-pix_fmt', 'rgba', join(OUT, name)],
    { stdio: 'pipe' },
  );
  console.log(`wrote        ${name}  (${size}px${inset ? `, ${Math.round(inset * 200)}% safe margin` : ''})`);
}

emit('icon-180.png', 180);
emit('icon-192.png', 192);
emit('icon-512.png', 512);
// Android keeps roughly the middle 80% of a maskable icon; 11% each side
// leaves the dog, the wreath and the paw print all comfortably inside.
emit('icon-maskable-512.png', 512, 0.11);

rmSync(TMP, { recursive: true, force: true });
