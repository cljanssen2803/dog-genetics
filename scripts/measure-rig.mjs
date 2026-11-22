/**
 * Works out where the ears and the tail attach on each body, by measuring
 * the artwork rather than by eye.
 *
 * The bodies are drawn earless and tailless on purpose: that is what lets a
 * pug wear erect ears. The renderer puts those parts back using two points
 * per body, and until now those points were measured by hand, which is slow
 * and goes stale the moment a stencil is redrawn.
 *
 * Two landmarks do it:
 *   THE RUMP    the top of the back at its rear end, where a tail roots
 *   THE SKULL   the highest point of the head, where an ear sits
 * Both are read off the alpha channel, then nudged by the same offsets the
 * hand-measured table used, so the new numbers drop into the old renderer.
 *
 *   node scripts/measure-rig.mjs bodies-v3
 */
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const TMP = join(process.cwd(), 'art-in', '.rtmp');
mkdirSync(TMP, { recursive: true });
const W = 724;   // measure on the game's own canvas, so the answer is in its
const H = 543;   // coordinates and needs no conversion

/**
 * Small offsets from the landmark to where the part actually roots.
 *
 * The tail is pushed INTO the dog, forward of the rump corner and below it,
 * because the tail is drawn behind the body: a root buried a little way
 * inside can never open into a gap, whereas a root sat exactly on the
 * outline leaves one the moment anything is scaled. The first version of
 * this file had the sign the other way, which hung every tail a couple of
 * percent off the back of the dog with daylight between.
 */
const TAIL_FORWARD = 2.4; // percent of canvas width, forward of the rump
const TAIL_DOWN = 3.2;    // percent of canvas height, below it
const EAR_DOWN = 6.0;     // percent of canvas height, below the skull top

function rig(path) {
  const raw = join(TMP, 'r.rgba');
  execFileSync(ffmpeg, ['-y', '-i', path, '-vf', `scale=${W}:${H}`, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const b = readFileSync(raw);
  const on = (x, y) => b[(y * W + x) * 4 + 3] > 40;

  // Topmost dog pixel in each column, and the box the dog fills.
  const top = new Int32Array(W).fill(-1);
  let x0 = W, x1 = -1;
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      if (!on(x, y)) continue;
      top[x] = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      break;
    }
  }
  const len = x1 - x0 + 1;

  // THE RUMP.
  //
  // Not simply "the left edge of the dog": on most of these drawings the
  // hind foot or the hock reaches further back than the rump does, so the
  // leftmost column is a leg, and its topmost pixel is halfway down the leg.
  //
  // Instead find the back line first - the highest the dog's outline gets
  // across its middle - then walk backwards along the top of the dog and
  // stop at the last column that is still roughly at that height. That is
  // the corner where the back turns down into the tail.
  let backY = H;
  for (let x = Math.round(x0 + len * 0.15); x <= Math.round(x0 + len * 0.6); x++) {
    if (top[x] >= 0 && top[x] < backY) backY = top[x];
  }
  const ground = (() => {
    let g = 0;
    for (let x = x0; x <= x1; x++) for (let y = H - 1; y > g; y--) if (on(x, y)) { g = y; break; }
    return g;
  })();
  const height = ground - backY;
  let rumpX = Math.round(x0 + len * 0.15);
  for (let x = rumpX; x >= x0; x--) {
    if (top[x] < 0 || top[x] > backY + height * 0.22) break;
    rumpX = x;
  }
  const rumpY = top[rumpX];

  // THE SKULL. The head is in the front third; its top is the highest pixel
  // there. Stop short of the muzzle, which dips away in front of the eyes.
  let skullX = x1;
  let skullY = H;
  for (let x = Math.round(x1 - len * 0.32); x <= Math.round(x1 - len * 0.06); x++) {
    if (top[x] >= 0 && top[x] < skullY) { skullY = top[x]; skullX = x; }
  }

  const pc = (v, of) => Math.round((v / of) * 1000) / 10;
  return {
    ear: [pc(skullX, W), pc(skullY, H) + EAR_DOWN],
    tail: [pc(rumpX, W) + TAIL_FORWARD, pc(rumpY, H) + TAIL_DOWN],
  };
}

const folder = process.argv[2] ?? 'bodies-v3';
const dir = join(process.cwd(), 'public', 'sprites2', folder);
const out = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith('.png')).sort()) {
  const r = rig(join(dir, f));
  const key = f.replace('.png', '');
  // A name with a hyphen is not a bare JavaScript key.
  const safe = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key}'`;
  out.push(`  ${safe}: { ear: [${r.ear[0]}, ${r.ear[1].toFixed(1)}], tail: [${r.tail[0].toFixed(1)}, ${r.tail[1].toFixed(1)}] },`);
}
rmSync(TMP, { recursive: true, force: true });
console.log('const RIG = {\n' + out.join('\n') + '\n};');
