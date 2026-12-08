// Verify the bundled upstream snapshot offline. --fetch explicitly downloads
// only the same pinned official URLs and refuses bytes with a different digest.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const base = new URL('../mdpro/js/mermaid/mermaid-editor/references/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', base), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
if (manifest.version !== '11.14.0' || !/^[a-f0-9]{40}$/.test(manifest.upstream.commit)) throw Error('Unexpected Mermaid reference version');
for (const source of manifest.sources) {
  if (!source.url.startsWith('https://raw.githubusercontent.com/mermaid-js/mermaid/' + manifest.upstream.commit + '/')) throw Error('Unpinned source URL');
  if (!/^upstream\/[\w.-]+$/.test(source.file)) throw Error('Invalid source destination');
  const file = new URL(source.file, base);
  const bytes = process.argv.includes('--fetch')
    ? Buffer.from(await (await fetch(source.url)).arrayBuffer()) : await readFile(file);
  if (bytes.length !== source.bytes || digest(bytes) !== source.sha256) throw Error('Upstream digest mismatch: ' + source.file);
  if (process.argv.includes('--fetch')) await writeFile(file, bytes);
}
if (digest(await readFile(new URL(manifest.general, base))) !== manifest.generalSha256) throw Error('General guide digest mismatch');
for (const [key, file] of Object.entries(manifest.diagrams)) {
  const bytes = await readFile(new URL(file, base));
  if (digest(bytes) !== manifest.assets[key].sha256) throw Error('Typed guide digest mismatch: ' + key);
}
console.log('Verified Mermaid ' + manifest.version + ': ' + manifest.sources.length + ' upstream files, ' + Object.keys(manifest.diagrams).length + ' typed guides, MIT license');
