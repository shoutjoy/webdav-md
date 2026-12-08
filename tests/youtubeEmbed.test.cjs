const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {}, URL, Map, Set };
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../mdpro/js/render/youtube-embed.js'), 'utf8'), context);
const parse = context.window.YouTubeEmbed.parseUrl;

test('watch/radio, short, Shorts, live and embed URLs select only a valid video', () => {
    for (const url of [
        'https://www.youtube.com/watch?v=gl_ENoBPUiY&list=RDgl_ENoBPUiY&start_radio=1',
        'https://youtu.be/gl_ENoBPUiY?si=share',
        'https://m.youtube.com/shorts/gl_ENoBPUiY',
        'https://www.youtube.com/live/gl_ENoBPUiY',
        'https://www.youtube-nocookie.com/embed/gl_ENoBPUiY'
    ]) assert.equal(parse(url).src, 'https://www.youtube.com/embed/gl_ENoBPUiY');
});
test('timestamps are normalized without forwarding other player parameters', () => {
    for (const time of ['t=1h2m3s', 'start=3723', 't=3723s']) {
        assert.equal(parse('https://youtu.be/gl_ENoBPUiY?' + time + '&autoplay=1').src,
            'https://www.youtube.com/embed/gl_ENoBPUiY?start=3723');
    }
    assert.equal(parse('https://youtu.be/gl_ENoBPUiY#t=90').start, 90);
    assert.equal(parse('https://youtu.be/gl_ENoBPUiY?t=bad').start, 0);
});
test('rejects spoofed hosts, protocols, credentials, ports, playlists and invalid IDs', () => {
    for (const url of [
        'https://youtube.com.evil.test/watch?v=gl_ENoBPUiY',
        'https://evil.test/youtube.com/watch?v=gl_ENoBPUiY',
        'javascript:alert(1)', 'file:///gl_ENoBPUiY', '//youtu.be/gl_ENoBPUiY',
        'https://user@youtu.be/gl_ENoBPUiY', 'https://youtu.be:8080/gl_ENoBPUiY',
        'https://www.youtube.com/playlist?list=PLtest',
        'https://youtu.be/short', 'https://youtu.be/gl_ENoBPUiY/other',
        'https://www.youtube.com/watch?v=gl_ENoBPUiY%22%3E'
    ]) assert.equal(parse(url), null, url);
});
