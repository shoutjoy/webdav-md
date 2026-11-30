export function sharedMarkdownFilename(name) {
  const basename = String(name || '').split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '');
  const stem = basename.replace(/\.(md|markdown|txt)$/i, '').replace(/[. ]+$/, '') || 'document';
  return `${stem}.md`;
}

export function downloadSharedMarkdown(shared) {
  const blob = new Blob([shared.content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sharedMarkdownFilename(shared.name);
  document.body.appendChild(anchor);
  try { anchor.click(); }
  finally {
    anchor.remove();
    // Let browsers consume the download before releasing the URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
