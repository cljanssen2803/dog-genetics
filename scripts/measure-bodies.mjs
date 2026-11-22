/**
 * Measures the CONVERTED stencils, the ones with a real alpha channel, so
 * there is no guessing about where the dog ends: alpha tells us.
 *
 * Everything is reported in withers units — the dog's own height — because
 * that is how breed standards are written, and because it makes two dogs
 * comparable no matter what size they were drawn.
 *
 *   node scripts/measure-bodies.mjs bodies-v3 bodies-new
 */

import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const TMP = join(process.cwd(), 'art-in', '.mtmp');
mkdirSync(TMP, { recursive: true });
const W = 480;

/** Read one sprite as a boolean "is this pixel dog" grid. */
function mask(path) {
  const raw = join(TMP, 'm.rgba');
  execFileSync(ffmpeg, ['-y', '-i', path, '-vf', `scale=${W}:-2`, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const b = readFileSync(raw);
  const h = b.length / 4 / W;
  const on = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i++) on[i] = b[i * 4 + 3] > 40 ? 1 : 0;
  return { on, w: W, h };
}

function measure(path) {
  const { on, w, h } = mask(path);

  // The box the dog occupies.
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const height = y1 - y0 + 1;
  const length = x1 - x0 + 1;

  // For each column, the topmost and bottommost dog pixel.
  const top = new Int32Array(w).fill(-1);
  const bot = new Int32Array(w).fill(-1);
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      if (!on[y * w + x]) continue;
      if (top[x] < 0) top[x] = y;
      bot[x] = y;
    }
  }

  // THE BACK LINE: the topmost pixel over the middle of the body, which
  // skips the head and the ears.
  let back = y1;
  for (let x = Math.round(x0 + length * 0.15); x <= Math.round(x0 + length * 0.55); x++) {
    if (top[x] >= 0 && top[x] < back) back = top[x];
  }

  // BODY DEPTH, not "the lowest underline".
  //
  // Reading the bottom of each column finds the feet on any column that
  // passes through a leg, and on a cobby dog with thick legs set close
  // together that is most of them. So instead: walk DOWN from the back and
  // stop at the first gap. That run is the body — back to belly — because
  // below the belly the legs are separate runs with paper between them.
  const depths = [];
  for (let x = Math.round(x0 + length * 0.25); x <= Math.round(x0 + length * 0.6); x++) {
    if (top[x] < 0) continue;
    // Not "walk down from the topmost pixel": on a shaggy, wire or corded
    // coat the topmost pixel is the tip of a hair standing clear of the
    // back, and the walk stops in the gap under it after two pixels. Take
    // the LONGEST unbroken run in the column instead - that is the body,
    // whatever is floating above it.
    let bestLen = 0;
    let bestEnd = top[x];
    let runStart = -1;
    for (let y = top[x]; y <= y1 + 1; y++) {
      const solid = y <= y1 && on[y * w + x] === 1;
      if (solid && runStart < 0) runStart = y;
      if (!solid && runStart >= 0) {
        if (y - runStart > bestLen) { bestLen = y - runStart; bestEnd = y - 1; }
        runStart = -1;
      }
    }
    depths.push({ x, bottom: bestEnd });
  }
  depths.sort((a, b) => a.bottom - b.bottom);
  // The median column, so one stray run cannot move the answer.
  const belly = depths.length ? depths[Math.floor(depths.length / 2)].bottom : y1;

  // TUCK: how far the underline rises behind the ribs, as a share of height.
  const highest = depths.length ? depths[0].bottom : y1;

  const wither = y1 - back; // ground to top of back
  return {
    chest: (belly - back) / wither,       // how much of the dog is body
    leg: (y1 - belly) / wither,           // how much of the dog is leg
    tuck: Math.max(0, (belly - highest) / wither),
    long: length / wither,                // body length in withers units
  };
}

const folders = process.argv.slice(2);
if (!folders.length) folders.push('bodies-v3');
console.log('body                  chest    leg   tuck   length');
for (const folder of folders) {
  const dir = join(process.cwd(), 'public', 'sprites2', folder);
  if (!existsSync(dir)) continue;
  console.log(`-- ${folder}`);
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
    const m = measure(join(dir, f));
    console.log(
      `${f.replace('.png', '').padEnd(20)} ${m.chest.toFixed(2).padStart(5)}` +
      ` ${m.leg.toFixed(2).padStart(6)} ${m.tuck.toFixed(2).padStart(6)} ${m.long.toFixed(2).padStart(7)}`,
    );
  }
}
rmSync(TMP, { recursive: true, force: true });
