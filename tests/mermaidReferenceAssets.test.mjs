import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = new URL('../mdpro/js/mermaid/mermaid-editor/references/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('reference provenance pins original upstream docs to the actual 11.14 release commit', () => {
  assert.equal(manifest.version, '11.14.0');
  assert.equal(manifest.upstream.tag, 'mermaid@11.14.0');
  assert.equal(manifest.upstream.commit, '2b9d054d622101a727b03c5d47a15f3bd98125fa');
  assert.equal(manifest.upstream.license, 'MIT');
  assert.match(readFileSync(new URL(manifest.upstream.licenseFile, base), 'utf8'), /MIT License/);
  for (const source of manifest.sources) {
    assert.ok(source.url.startsWith('https://raw.githubusercontent.com/mermaid-js/mermaid/' + manifest.upstream.commit + '/'));
    assert.match(source.file, /^upstream\/[\w.-]+$/);
    const bytes = readFileSync(new URL(source.file, base));
    assert.equal(bytes.length, source.bytes); assert.equal(hash(bytes), source.sha256, source.file);
  }
});
test('runtime reference guides are bounded, native-only, hash-checked and have complete examples', () => {
  assert.equal(Object.keys(manifest.diagrams).length, 26);
  const general = readFileSync(new URL(manifest.general, base));
  assert.equal(hash(general), manifest.generalSha256);
  assert.ok(general.toString().length < 6500);
  for (const [key, file] of Object.entries(manifest.diagrams)) {
    assert.match(file, /^[a-z0-9]+\.md$/);
    const bytes = readFileSync(new URL(file, base)), text = bytes.toString();
    assert.equal(hash(bytes), manifest.assets[key].sha256, key);
    assert.ok(text.length < 6000, key); assert.ok(text.length > 500, key);
    assert.match(text, /2b9d054d622101a727b03c5d47a15f3bd98125fa/);
    assert.equal((text.match(/^```mermaid$/gm) || []).length, 1, key);
    assert.equal((text.match(/^```$/gm) || []).length, 1, key);
  }
  assert.match(readFileSync(new URL('xychart.md', base), 'utf8'), /not native 11\.14 grammar/);
});
