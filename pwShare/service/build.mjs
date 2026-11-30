import { cp, mkdir, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
async function packageDirectory(name) {
  let directory = dirname(fileURLToPath(import.meta.resolve(name)));
  for (;;) {
    try { await access(resolve(directory, 'package.json')); return directory; }
    catch { const parent = dirname(directory); if (directory === parent) throw new Error(`Package missing: ${name}`); directory = parent; }
  }
}
await mkdir(resolve(here, 'static/vendor'), { recursive: true });
for (const [name, source, target] of [
  ['markdown-it', 'dist/browser/markdown-it.umd.min.js', 'markdown-it.js'],
  ['dompurify', 'dist/purify.min.js', 'purify.js'],
  ['mermaid', 'dist', 'mermaid'],
]) {
  const directory = await packageDirectory(name);
  await cp(resolve(directory, source), resolve(here, 'static/vendor', target), { recursive: true });
  await cp(resolve(directory, 'LICENSE'), resolve(here, 'static/vendor', `${name}.LICENSE`));
}
await cp(resolve(here, '../../mdpro/js/math_render/math_render.js'), resolve(here, 'static/vendor/math_render.js'));
await cp(resolve(here, '../../mdpro/vendor/mathjax/tex-mml-svg.min.js'), resolve(here, 'static/vendor/mathjax.js'));
await cp(resolve(here, '../../mdpro/vendor/mathjax/LICENSE'), resolve(here, 'static/vendor/mathjax.LICENSE'));
console.log('pwShare viewer assets built locally.');
