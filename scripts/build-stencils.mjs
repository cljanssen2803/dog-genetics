/**
 * Turns a white-on-white illustration into a sprite the existing pipeline
 * can use.
 *
 * The game's renderer wants a stencil: the dog's own shape as the alpha
 * channel, with white-to-grey inside it carrying the artist's shading. It
 * then masks, tints from the genes, paints the markings and lays the
 * shading back on top in multiply. That architecture is sound and nothing
 * here changes it — this only produces assets for it.
 *
 * The hard part is that the dog is white and the paper is white, so the
 * background cannot be found by colour. It is found by FLOODING IN FROM THE
 * EDGES: everything reachable from outside the picture without crossing the
 * dog's outline is background; everything else is dog. That is why the
 * outline matters so much, and why the bold-outline illustrations convert
 * cleanly while the soft pencil ones leak.
 *
 *   node scripts/build-stencils.mjs
 *   -> public/sprites2/bodies/*.png  and a report of which ones leaked
 */

import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const IN = join(process.cwd(), 'art-in', process.argv[2] ?? 'stencils');
const OUT = join(process.cwd(), 'public', 'sprites2', process.argv[3] ?? 'bodies');
const TMP = join(process.cwd(), 'art-in', '.sttmp');
if (!existsSync(IN)) throw new Error('no art-in/stencils folder');
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

/**
 * WHERE ON THE CANVAS THE DOG GOES.
 *
 * Not flush to the edges, which is what cropping to the dog gave at first
 * and which looked tidy until the tails went on. A tail is drawn as its own
 * layer in the same canvas, rooted at the rump and trailing BACKWARDS, so
 * it needs empty canvas behind the dog to live in - and a greyhound's whip
 * tail is nearly a quarter of the canvas long. Flush to the left edge, the
 * rump sat 12% in and the tail ran off the picture and was clipped away.
 *
 * The same goes upwards for an erect ear, and downwards: the game draws its
 * ground line at 88% of the canvas, not at the very bottom.
 */
const LEFT = 0.16;    // room behind the dog for the tail
const RIGHT = 0.04;   // a little in front of the nose
const TOP = 0.06;     // room above the back for an ear
const GROUND = 0.88;  // where the feet stand

const W = 724; // the canvas the existing sprites use
const H = 543;

/**
 * Decode to greyscale at the illustration's OWN resolution, not the game's.
 *
 * Shrinking to the canvas width first would throw away detail before the dog
 * is even found, and a dog drawn small on a big page would end up a handful
 * of pixels wide. Decode everything, crop to the dog, scale once at the end.
 * Pages larger than this are shrunk only because the flood fill walks every
 * pixel and there is no detail worth the wait beyond it.
 */
const MAX_DECODE = 1600;

/** Ask ffmpeg how big the picture is. It reports the size while refusing to
 *  decode without an output, so the answer arrives on the error stream. */
function sizeOf(file) {
  try {
    execFileSync(ffmpeg, ['-i', join(IN, file)], { stdio: 'pipe' });
  } catch (err) {
    const m = /,\s(\d+)x(\d+)/.exec(String(err.stderr));
    if (m) return { w: Number(m[1]), h: Number(m[2]) };
  }
  throw new Error(`could not read the size of ${file}`);
}

function load(file) {
  const src = sizeOf(file);
  // Keep the illustration's own resolution, capped only so the flood fill,
  // which walks every pixel, does not crawl on a very large page.
  const w = Math.min(MAX_DECODE, src.w - (src.w % 2));
  const h = Math.round((src.h * w) / src.w / 2) * 2;
  const raw = join(TMP, 'in.gray');
  execFileSync(
    ffmpeg,
    ['-y', '-i', join(IN, file), '-vf', `scale=${w}:${h}`, '-pix_fmt', 'gray', '-f', 'rawvideo', raw],
    { stdio: 'pipe' },
  );
  return { bytes: readFileSync(raw), w, h };
}

/**
 * Everything reachable from the border without crossing a dark pixel is
 * background. `wall` is how dark a pixel has to be to stop the flood: too
 * high and the flood leaks through a soft outline and eats the dog, too low
 * and it cannot get into the gaps between the legs.
 */
function background(img, wall) {
  const { bytes, w, h } = img;
  const out = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (out[i] || bytes[i] < wall) return;
    out[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    const y = (i / w) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  return out;
}

const files = readdirSync(IN).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
console.log('stencil             ofpage framing  verdict');

for (const file of files) {
  const img = load(file);
  const { bytes, w, h } = img;

  // A dark outline is anything meaningfully darker than the paper.
  const bg = background(img, 236);
  let dog = 0;
  for (let i = 0; i < bg.length; i++) if (!bg[i]) dog += 1;
  const coverage = dog / bg.length;

  // Sanity: a dog should occupy a third to three-quarters of the frame.
  // Far less means the flood ate it; far more means the flood never got in.
  const verdict = coverage < 0.015 ? 'LEAKED - outline too soft' : coverage > 0.85 ? 'FLOOD BLOCKED' : 'ok';

  // KEEP ONLY THE DOG.
  //
  // The generator sometimes leaves a stray mark somewhere on the page - a
  // stub of a second drawing, a smudge at the edge. The flood fill treats
  // it as foreground like anything else, and because the crop below uses
  // the bounding box, one speck in a corner stretches the box across the
  // whole page and the dog comes out small and off-centre.
  //
  // But "throw away everything except the biggest shape" is too blunt: on a
  // shaggy, corded or wire coat, dozens of fur wisps are drawn just clear of
  // the body and are separate shapes of their own. Those are the coat, and
  // losing them would shave the dog. So the test is not size, it is DISTANCE:
  // keep whatever sits on or near the main shape, drop whatever is off on its
  // own elsewhere on the page.
  const keep = (() => {
    const label = new Int32Array(bg.length).fill(-1);
    const boxes = [];
    let best = -1;
    let bestSize = 0;
    const stack = [];
    for (let seed = 0; seed < bg.length; seed++) {
      if (bg[seed] || label[seed] >= 0) continue;
      const id = boxes.length;
      const box = { x0: w, y0: h, x1: -1, y1: -1, size: 0 };
      boxes.push(box);
      stack.push(seed);
      label[seed] = id;
      while (stack.length) {
        const i = stack.pop();
        const x = i % w;
        const y = (i / w) | 0;
        box.size += 1;
        if (x < box.x0) box.x0 = x;
        if (x > box.x1) box.x1 = x;
        if (y < box.y0) box.y0 = y;
        if (y > box.y1) box.y1 = y;
        if (x > 0 && !bg[i - 1] && label[i - 1] < 0) { label[i - 1] = id; stack.push(i - 1); }
        if (x < w - 1 && !bg[i + 1] && label[i + 1] < 0) { label[i + 1] = id; stack.push(i + 1); }
        if (y > 0 && !bg[i - w] && label[i - w] < 0) { label[i - w] = id; stack.push(i - w); }
        if (y < h - 1 && !bg[i + w] && label[i + w] < 0) { label[i + w] = id; stack.push(i + w); }
      }
      if (box.size > bestSize) { bestSize = box.size; best = id; }
    }

    // A fur wisp is drawn just off the body, so its box still sits INSIDE
    // the dog's own box. A stray mark is somewhere else on the page, so its
    // box clears the dog's box entirely in at least one direction. That
    // overlap test separates them without having to guess a distance.
    //
    // The size escape is for safety: anything as big as a fiftieth of the
    // dog is kept whatever its position, because at that size it is far more
    // likely to be part of the drawing than a smudge.
    const dog = boxes[best];
    const near = boxes.map((b, i) =>
      i === best ||
      b.size > dog.size / 50 ||
      (b.x1 >= dog.x0 && b.x0 <= dog.x1 && b.y1 >= dog.y0 && b.y0 <= dog.y1));
    return { label, near, dropped: near.filter((n) => !n).length };
  })();
  for (let i = 0; i < bg.length; i++) {
    if (!bg[i] && !keep.near[keep.label[i]]) bg[i] = 1;
  }

  // CROP TO THE DOG.
  //
  // The illustrations do not arrive framed the same way: some fill the page,
  // some sit small in the middle of a lot of paper. Scaling the whole page
  // onto the game's canvas would therefore make one dog huge and the next a
  // speck. So find the box the dog actually occupies and use only that. Every
  // stencil then arrives at the same size, which is what lets the renderer
  // compare them and stretch them to a dog's real proportions later.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (bg[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) {
    console.log(`${file.replace(/\.\w+$/, '').padEnd(20)}     -   EMPTY - no dog found`);
    continue;
  }
  // A couple of pixels of breathing room so the outline is never shaved off.
  x0 = Math.max(0, x0 - 2);
  y0 = Math.max(0, y0 - 2);
  x1 = Math.min(w - 1, x1 + 2);
  y1 = Math.min(h - 1, y1 + 2);
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  // How much of the page the dog was drawn on, which is worth knowing: a
  // small number means the generator drew a stamp rather than a portrait.
  const framing = (cw * ch) / (w * h);

  // Build RGBA for the cropped box: alpha from the mask, grey from the
  // drawing, with the paper's own off-white lifted to pure white so the tint
  // reads cleanly.
  const rgba = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const src = (y + y0) * w + (x + x0);
      const dst = (y * cw + x) * 4;
      const v = bytes[src];
      // Stretch 150..255 onto 90..255: keeps the shading, drops the paper tint.
      const shade = Math.max(0, Math.min(255, Math.round(((v - 150) / 105) * 165 + 90)));
      rgba[dst] = shade;
      rgba[dst + 1] = shade;
      rgba[dst + 2] = shade;
      rgba[dst + 3] = bg[src] ? 0 : 255;
    }
  }

  const rawOut = join(TMP, 'out.rgba');
  writeFileSync(rawOut, rgba);
  const name = file.replace(/\.\w+$/, '.png');
  // Fit onto the game's canvas INSIDE the margins, standing on the ground.
  execFileSync(
    ffmpeg,
    ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw}x${ch}`, '-i', rawOut,
     '-vf',
     `scale=${Math.round(W * (1 - LEFT - RIGHT))}:${Math.round(H * (GROUND - TOP))}:force_original_aspect_ratio=decrease,` +
     `pad=${W}:${H}:${Math.round(W * LEFT)}+(${Math.round(W * (1 - LEFT - RIGHT))}-iw)/2:${Math.round(H * GROUND)}-ih:color=#00000000`,
     join(OUT, name)],
    { stdio: 'pipe' },
  );

  console.log(
    `${file.replace(/\.\w+$/, '').padEnd(20)} ${(coverage * 100).toFixed(0).padStart(5)}%` +
    ` ${(framing * 100).toFixed(0).padStart(6)}%   ${verdict}` +
    (keep.dropped ? `  (dropped ${keep.dropped} stray mark${keep.dropped > 1 ? 's' : ''})` : ''),
  );
}

rmSync(TMP, { recursive: true, force: true });
console.log(`\nwrote ${files.length} stencils to public/sprites2/bodies/`);
