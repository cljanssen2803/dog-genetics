/**
 * A labelled sheet of any folder of converted parts - ears, tails - so the
 * names can be checked by eye. Self-contained: the pictures are inlined, so
 * the one file can be sent anywhere.
 *
 *   node scripts/part-sheet.mjs ears "The ten ears"
 */
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2] ?? 'ears';
const title = process.argv[3] ?? folder;
const dir = join(process.cwd(), 'public', 'sprites2', folder);
const TMP = join(process.cwd(), 'art-in', '.psheet');
mkdirSync(TMP, { recursive: true });

const cards = readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((f) => {
  const out = join(TMP, 't.png');
  execFileSync(ffmpeg, ['-nostdin', '-y', '-i', join(dir, f), '-vf', 'scale=220:-1', out], { stdio: 'pipe' });
  const data = readFileSync(out).toString('base64');
  return `<figure><img src="data:image/png;base64,${data}" alt="${f}">
    <figcaption>${f.replace('.png', '')}</figcaption></figure>`;
}).join('\n');

writeFileSync(`${folder}-sheet.html`, `<!doctype html><meta charset="utf-8"><title>${title}</title>
<style>
 body{margin:0;padding:24px;background:#fffaf0;color:#2c2d5a;font:14px Inter,system-ui,sans-serif}
 h1{font:600 22px Georgia,serif;margin:0 0 14px}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
 figure{margin:0;background:#fff;border:2px solid #2c2d5a;border-radius:14px;padding:6px;text-align:center}
 /* Checker behind the part, so a hole in the cut-out is obvious. */
 img{width:100%;display:block;background:
   linear-gradient(45deg,#e4e4ef 25%,transparent 25%,transparent 75%,#e4e4ef 75%) 0 0/14px 14px,
   linear-gradient(45deg,#e4e4ef 25%,transparent 25%,transparent 75%,#e4e4ef 75%) 7px 7px/14px 14px,#fff}
 figcaption{font-size:12.5px;font-weight:600;padding:4px 0 2px}
</style>
<h1>${title}</h1><div class="grid">${cards}</div>`);
rmSync(TMP, { recursive: true, force: true });
console.log(`wrote ${folder}-sheet.html`);
