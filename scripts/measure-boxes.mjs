/**
 * The landmarks a marking mask has to be fitted to, for every body.
 *
 * A bounding box is not enough. Stretching a mask corner-to-corner puts the
 * white that belongs on a moderate dog's legs onto a dachshund's back,
 * because the dachshund's legs are a sixth of its height and the moderate
 * dog's are well over half. The join between body and leg - the BELLY line -
 * has to be matched too, which means two bands rather than one stretch.
 *
 *   node scripts/measure-boxes.mjs kit
 */
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const TMP = join(process.cwd(), 'art-in', '.btmp');
mkdirSync(TMP, { recursive: true });
const W = 724;
const H = 543;

function landmarks(path) {
  const raw = join(TMP, 'b.rgba');
  execFileSync(ffmpeg, ['-nostdin', '-y', '-i', path, '-vf', `scale=${W}:${H}`, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw], { stdio: 'pipe' });
  const b = readFileSync(raw);
  const on = (x, y) => b[(y * W + x) * 4 + 3] > 40;

  const top = new Int32Array(W).fill(-1);
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      if (!on(x, y)) continue;
      if (top[x] < 0) top[x] = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const len = x1 - x0 + 1;

  // The back, over the middle of the dog so the head and ears are skipped.
  let back = H;
  for (let x = Math.round(x0 + len * 0.15); x <= Math.round(x0 + len * 0.6); x++) {
    if (top[x] >= 0 && top[x] < back) back = top[x];
  }

  // The belly: the longest unbroken run down each column is the body, and
  // its lower end is where the legs start. Taking the longest run rather
  // than walking from the topmost pixel matters on a shaggy coat, where the
  // top pixel is the tip of a hair with a gap beneath it.
  const ends = [];
  for (let x = Math.round(x0 + len * 0.25); x <= Math.round(x0 + len * 0.6); x++) {
    if (top[x] < 0) continue;
    let bestLen = 0, bestEnd = top[x], runStart = -1;
    for (let y = top[x]; y <= y1 + 1; y++) {
      const solid = y <= y1 && on(x, y);
      if (solid && runStart < 0) runStart = y;
      if (!solid && runStart >= 0) {
        if (y - runStart > bestLen) { bestLen = y - runStart; bestEnd = y - 1; }
        runStart = -1;
      }
    }
    ends.push(bestEnd);
  }
  ends.sort((a, b) => a - b);
  const belly = ends.length ? ends[Math.floor(ends.length / 2)] : y1;

  const pc = (v, of) => Math.round((v / of) * 1000) / 10;
  return [pc(x0, W), pc(back, H), pc(x1, W), pc(belly, H), pc(y1, H)];
}

const folder = process.argv[2] ?? 'kit';
const dir = join(process.cwd(), 'public', 'sprites2', folder);
const out = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
  const l = landmarks(join(dir, f));
  out.push(`  'body-${f.replace('.png', '').toLowerCase()}.png': [${l.join(', ')}],`);
}
rmSync(TMP, { recursive: true, force: true });
console.log('{\n' + out.join('\n') + '\n}');
