/**
 * Works out where each ear and tail attaches, and how big it should be.
 *
 * This replaces a table that was measured by hand, one part at a time, and
 * which went stale the moment the artwork was redrawn. The prompts for the
 * new parts were written specifically so this could be automatic:
 *
 *   A STANDING EAR was drawn with its cut edge at the bottom of the frame.
 *   A HANGING EAR  was drawn with its cut edge at the top.
 *   A TAIL         was drawn with its cut edge at the right.
 *
 * The cut edge is found rather than assumed: it is the flat one. A real ear
 * tapers to a tip at its free end and is wide and straight where it was cut
 * off the skull, so whichever end of the drawing is widest is the join.
 *
 *   node scripts/measure-fits.mjs
 */
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const TMP = join(process.cwd(), 'art-in', '.ftmp');
mkdirSync(TMP, { recursive: true });
const W = 724;
const H = 543;

/**
 * How big each part should be on the dog, as a share of the sprite canvas.
 * These come from anatomy, not from the drawings: every part was drawn at
 * roughly the same size on its own page, so the artwork cannot tell us that
 * a bulldog's screw tail is a tenth of a greyhound's whip.
 */
const EAR_HEIGHT = {
  erect: 0.20, semi: 0.17, button: 0.10, bat: 0.21, rose: 0.08,
  round: 0.11, drop: 0.17, shortdrop: 0.13, hound: 0.26, spaniel: 0.23,
};
const TAIL_LENGTH = {
  full: 0.30, whip: 0.33, sabre: 0.29, sickle: 0.21, curled: 0.15,
  screw: 0.07, bob: 0.06, bobfluff: 0.09, plume: 0.29, flag: 0.27,
  brush: 0.25, bushy: 0.25, curlfluff: 0.19, otter: 0.23,
};

function load(path) {
  const raw = join(TMP, 'f.rgba');
  execFileSync(ffmpeg, ['-nostdin', '-y', '-i', path, '-vf', `scale=${W}:${H}`, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const b = readFileSync(raw);
  const on = (x, y) => b[(y * W + x) * 4 + 3] > 40;
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return { on, x0, x1, y0, y1 };
}

/** How many lit pixels are in a row, and where their middle is. */
function row(img, y) {
  let first = -1;
  let last = -1;
  for (let x = img.x0; x <= img.x1; x++) {
    if (!img.on(x, y)) continue;
    if (first < 0) first = x;
    last = x;
  }
  return { width: last - first + 1, mid: (first + last) / 2 };
}

/** The same down a column, for a tail's root. */
function col(img, x) {
  let first = -1;
  let last = -1;
  for (let y = img.y0; y <= img.y1; y++) {
    if (!img.on(x, y)) continue;
    if (first < 0) first = y;
    last = y;
  }
  return { height: last - first + 1, mid: (first + last) / 2 };
}

const pc = (v, of) => Math.round((v / of) * 1000) / 10;

function earFit(file, name) {
  const img = load(file);
  // Look a few pixels in from each end, past the outline's own thickness.
  const top = row(img, Math.min(img.y1, img.y0 + 4));
  const bottom = row(img, Math.max(img.y0, img.y1 - 4));
  // The cut edge is the wide, flat one; the free end tapers.
  const cutAtTop = top.width > bottom.width;
  const edge = cutAtTop ? top : bottom;
  const anchorY = cutAtTop ? img.y0 : img.y1;
  const natural = (img.y1 - img.y0 + 1) / H;
  const want = EAR_HEIGHT[name];
  return {
    anchor: [pc(edge.mid, W), pc(anchorY, H)],
    scale: want ? Math.round((want / natural) * 1000) / 1000 : 1,
    hangs: cutAtTop,
  };
}

function tailFit(file, name) {
  const img = load(file);
  // The root is the right edge; step in past the outline.
  const right = col(img, Math.max(img.x0, img.x1 - 4));
  const natural = (img.x1 - img.x0 + 1) / W;
  const want = TAIL_LENGTH[name];
  return {
    anchor: [pc(img.x1, W), pc(right.mid, H)],
    scale: want ? Math.round((want / natural) * 1000) / 1000 : 1,
  };
}

const out = { ears: {}, tails: {} };
for (const f of readdirSync(join(process.cwd(), 'public', 'sprites2', 'ears')).filter((f) => f.endsWith('.png'))) {
  const name = f.replace('.png', '');
  if (!EAR_HEIGHT[name]) continue;
  out.ears[name] = earFit(join(process.cwd(), 'public', 'sprites2', 'ears', f), name);
}
for (const f of readdirSync(join(process.cwd(), 'public', 'sprites2', 'tails')).filter((f) => f.endsWith('.png'))) {
  const name = f.replace('.png', '');
  if (!TAIL_LENGTH[name]) continue;
  out.tails[name] = tailFit(join(process.cwd(), 'public', 'sprites2', 'tails', f), name);
}
rmSync(TMP, { recursive: true, force: true });
console.log(JSON.stringify(out, null, 1));
