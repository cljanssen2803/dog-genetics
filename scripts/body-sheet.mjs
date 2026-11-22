/**
 * One page showing every converted stencil with what it measures, so the set
 * can be judged as a set: are these actually different dogs, or the same dog
 * wearing different coats?
 *
 *   node scripts/body-sheet.mjs  ->  body-sheet.html
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';
import { join } from 'node:path';

const folder = process.argv[2] ?? 'bodies-v3';
const dir = join(process.cwd(), 'public', 'sprites2', folder);
const files = readdirSync(dir).filter((f) => f.endsWith('.png')).sort();

// Reuse the measurer rather than repeating its logic here.
const out = execFileSync('node', ['scripts/measure-bodies.mjs', folder], { encoding: 'utf8' });
const stats = new Map();
for (const line of out.split('\n')) {
  const m = /^(\S+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)/.exec(line);
  if (m && m[1] !== 'body') stats.set(m[1], { chest: +m[2], leg: +m[3], long: +m[5] });
}

// Sort by build, leanest first, so near-duplicates sit next to each other.
files.sort((a, b) => (stats.get(a.replace('.png', ''))?.chest ?? 0) - (stats.get(b.replace('.png', ''))?.chest ?? 0));

// Inline shrunken copies so the page is one self-contained file that can be
// sent anywhere, rather than 6 MB of sprites plus a page that points at them.
const TMP = join(process.cwd(), 'art-in', '.sheet');
mkdirSync(TMP, { recursive: true });
function thumb(file) {
  const out = join(TMP, 't.png');
  execFileSync(ffmpeg, ['-y', '-i', join(dir, file), '-vf', 'scale=260:-1', out], { stdio: 'pipe' });
  return `data:image/png;base64,${readFileSync(out).toString('base64')}`;
}

const cards = files.map((f) => {
  const n = f.replace('.png', '');
  const s = stats.get(n) ?? { chest: 0, leg: 0, long: 0 };
  return `<figure>
    <img src="${thumb(f)}" alt="${n}">
    <figcaption><b>${n}</b><span>chest ${s.chest.toFixed(2)} · leg ${s.leg.toFixed(2)} · long ${s.long.toFixed(2)}</span></figcaption>
  </figure>`;
}).join('\n');

writeFileSync('body-sheet.html', `<!doctype html><meta charset="utf-8"><title>Stencil set</title>
<style>
 body{margin:0;padding:24px;background:#fffaf0;color:#2c2d5a;font:14px Inter,system-ui,sans-serif}
 h1{font:600 22px Georgia,serif;margin:0 0 4px}
 p{margin:0 0 18px;color:#585a86;max-width:70ch}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
 figure{margin:0;background:#fff;border:2px solid #2c2d5a;border-radius:14px;padding:6px;text-align:center}
 /* A checker behind the sprite proves the alpha channel really is cut out. */
 img{width:100%;display:block;background:
   linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%) 0 0/16px 16px,
   linear-gradient(45deg,#eee 25%,transparent 25%,transparent 75%,#eee 75%) 8px 8px/16px 16px,#fff}
 figcaption{font-size:12px;padding:4px 0 2px}
 figcaption span{display:block;color:#696a8f;font-size:11px;font-variant-numeric:tabular-nums}
</style>
<h1>Every stencil, sorted leanest to deepest</h1>
<p>Measurements are in withers units — the dog's own height at the shoulder. <b>chest</b> is how much
of that height is body, <b>leg</b> how much is leg, <b>long</b> is body length. Two dogs with the same
numbers are the same dog.</p>
<div class="grid">${cards}</div>`);
rmSync(TMP, { recursive: true, force: true });
console.log(`wrote body-sheet.html with ${files.length} stencils`);
