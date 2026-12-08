import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { formatShareCopy } from '../src/shareCopy.js';

test('plain URL copy preserves the original link', () => {
  const url = 'https://example.test/app/?document=%2F한글.md&server=https%3A%2F%2Fnas.test';
  assert.equal(formatShareCopy(url, 'url', '원문.md'), url);
});

test('Markdown copy renders a literal name and preserves a usable link destination', () => {
  const label = '문서 [1] _설명_ *강조* `코드` <본문> &copy; \\';
  const url = 'https://example.test/a(b)/?document=/a.md';
  const formatted = formatShareCopy(url, 'markdown', label);
  const inline = new MarkdownIt().parseInline(formatted, {})[0].children;
  assert.equal(inline[0].type, 'link_open');
  assert.equal(inline[0].attrGet('href'), url.replace('(b)', '%28b%29'));
  assert.equal(inline[1].type, 'text');
  assert.equal(inline[1].content, label);
  assert.equal(inline[2].type, 'link_close');
  assert.equal(inline.length, 3);
});

test('Markdown copy normalizes multiline labels into one link', () => {
  assert.equal(formatShareCopy('https://example.test/', 'markdown', '  첫 줄\n둘째 줄  '), '[첫 줄 둘째 줄](https://example.test/)');
});
