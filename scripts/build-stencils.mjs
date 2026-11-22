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

const W = 724; // the canvas the existing sprites use
const H = 543;

/** Decode to greyscale at a known width, keeping the aspect ratio. */
function load(file) {
  const raw = join(TMP, 'in.gray');
  execFileSync(ffmpeg, ['-y', '-i', join(IN, file), '-vf', `scale=${W}:-2`, '-pix_fmt', 'gray', '-f', 'rawvideo', raw], {
    stdio: 'pipe',
  });
  const bytes = readFileSync(raw);
  return { bytes, w: W, h: bytes.length / W };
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
console.log('stencil            coverage  verdict');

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
  const verdict = coverage < 0.08 ? 'LEAKED - outline too soft' : coverage > 0.85 ? 'FLOOD BLOCKED' : 'ok';

  // Build RGBA: alpha from the mask, grey from the drawing, with the paper's
  // own off-white lifted to pure white so the tint reads cleanly.
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < bg.length; i++) {
    const inside = !bg[i];
    const v = bytes[i];
    // Stretch 150..255 onto 90..255: keeps the shading, drops the paper tint.
    const shade = Math.max(0, Math.min(255, Math.round(((v - 150) / 105) * 165 + 90)));
    rgba[i * 4] = shade;
    rgba[i * 4 + 1] = shade;
    rgba[i * 4 + 2] = shade;
    rgba[i * 4 + 3] = inside ? 255 : 0;
  }

  const rawOut = join(TMP, 'out.rgba');
  writeFileSync(rawOut, rgba);
  const name = file.replace(/\.\w+$/, '.png');
  // Fit onto the game's canvas, standing on the ground line.
  execFileSync(
    ffmpeg,
    ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', rawOut,
     '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih):color=#00000000`,
     join(OUT, name)],
    { stdio: 'pipe' },
  );

  console.log(`${file.replace(/\.\w+$/, '').padEnd(20)} ${(coverage * 100).toFixed(0).padStart(5)}%   ${verdict}`);
}

rmSync(TMP, { recursive: true, force: true });
console.log(`\nwrote ${files.length} stencils to public/sprites2/bodies/`);
