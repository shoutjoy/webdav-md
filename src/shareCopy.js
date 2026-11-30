export function formatShareCopy(url, format, label) {
  if (format !== 'markdown') return url;
  const name = String(label || '').replace(/[\r\n]+/g, ' ').trim().replace(/[\\`*_[\]<>&]/g, '\\$&');
  const target = String(url).replace(/[()\\<>\s]/g, char => char === '(' ? '%28' : char === ')' ? '%29' : encodeURIComponent(char));
  return `[${name}](${target})`;
}
