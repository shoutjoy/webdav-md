(function (global) {
    'use strict';
    const renderedLinks = new WeakMap();
    const playerStates = new WeakMap();

    function parseTime(value) {
        const text = String(value || '').trim();
        if (/^\d+$/.test(text)) return Math.min(Number(text), 2147483647);
        const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i.exec(text);
        if (!match || !text) return 0;
        return Math.min(Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0), 2147483647);
    }

    function parseUrl(value) {
        let url;
        try { url = new URL(String(value || '').trim()); } catch (_) { return null; }
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
        const host = url.hostname.toLowerCase();
        let id = '';
        if (host === 'youtu.be' || host === 'www.youtu.be') {
            id = url.pathname.slice(1).replace(/\/$/, '');
        } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
            if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
            else {
                const match = /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(url.pathname);
                if (match) id = match[1];
            }
        } else if (host === 'www.youtube-nocookie.com' || host === 'youtube-nocookie.com') {
            const match = /^\/embed\/([\w-]+)\/?$/.exec(url.pathname);
            if (match) id = match[1];
        }
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
        const start = parseTime(url.searchParams.get('start') || url.searchParams.get('t') || url.hash.replace(/^#t=/, ''));
        const embed = new URL('https://www.youtube.com/embed/' + id);
        // A radio/share link still embeds the selected video, without starting its playlist.
        if (start) embed.searchParams.set('start', String(start));
        return { id: id, start: start, src: embed.href, watch: 'https://www.youtube.com/watch?v=' + id + (start ? '&t=' + start + 's' : '') };
    }

    function createCard(doc, video, states) {
        const card = doc.createElement('div');
        card.className = 'md-youtube-embed no-print';
        card.dataset.youtubeSrc = video.src;
        card.setAttribute('contenteditable', 'false');
        card.setAttribute('data-html2canvas-ignore', 'true');
        const frame = doc.createElement('iframe');
        frame.className = 'md-youtube-frame';
        frame.title = 'YouTube 영상 플레이어';
        frame.loading = 'lazy';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        if (states.get(video.src) !== false) frame.src = video.src;
        const caption = doc.createElement('p');
        caption.className = 'md-youtube-caption';
        caption.appendChild(doc.createTextNode('재생되지 않으면 '));
        const link = doc.createElement('a');
        link.href = video.watch;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'YouTube에서 보기';
        caption.appendChild(link);
        const player = doc.createElement('details');
        player.className = 'md-youtube-player';
        player.open = states.get(video.src) !== false;
        const toggle = doc.createElement('summary');
        toggle.className = 'md-youtube-toggle';
        const collapseLabel = doc.createElement('span');
        collapseLabel.className = 'md-youtube-collapse-label';
        collapseLabel.textContent = '영상 접기';
        const expandLabel = doc.createElement('span');
        expandLabel.className = 'md-youtube-expand-label';
        expandLabel.textContent = '영상 펼치기';
        toggle.append(collapseLabel, expandLabel);
        player.append(toggle, frame);
        player.addEventListener('toggle', function () {
            if (!player.isConnected) return;
            states.set(video.src, player.open);
            // Unload hidden media so a collapsed video cannot keep playing audio.
            // Reopening starts a fresh player at the link's original timestamp.
            if (player.open) {
                if (!frame.hasAttribute('src')) frame.src = video.src;
            } else frame.removeAttribute('src');
        });
        card.append(player, caption);
        return card;
    }

    function hydrate(root) {
        if (!root || typeof root.querySelectorAll !== 'function') return;
        let states = playerStates.get(root);
        if (!states) { states = new Map(); playerStates.set(root, states); }
        const groups = new Map();
        root.querySelectorAll('a[href]').forEach(function (link) {
            if (link.closest('pre,code,script,style,textarea,svg,math,mjx-container,.katex,.md-youtube-embed,.note-cover-page')) return;
            const video = parseUrl(link.getAttribute('href'));
            if (!video) return;
            const rendered = renderedLinks.get(link);
            if (rendered && root.contains(rendered) && rendered.dataset.youtubeSrc === video.src) return;
            let block = link.closest('p,h1,h2,h3,h4,h5,h6');
            if (block && !root.contains(block)) block = null;
            let append = false;
            if (!block) {
                block = link.closest('li,td,th');
                if (block && root.contains(block)) append = true;
                else block = link;
            }
            let group = groups.get(block);
            if (!group) {
                group = { append: append, videos: new Map() };
                groups.set(block, group);
            }
            if (!group.videos.has(video.src)) group.videos.set(video.src, { video: video, links: [] });
            group.videos.get(video.src).links.push(link);
        });
        groups.forEach(function (group, block) {
            const existing = new Map();
            let tail = block;
            if (group.append) {
                Array.from(block.children).forEach(function (child) {
                    if (child.classList.contains('md-youtube-embed')) existing.set(child.dataset.youtubeSrc, child);
                });
            } else {
                while (tail.nextElementSibling && tail.nextElementSibling.classList.contains('md-youtube-embed')) {
                    tail = tail.nextElementSibling;
                    existing.set(tail.dataset.youtubeSrc, tail);
                }
            }
            group.videos.forEach(function (entry) {
                let card = existing.get(entry.video.src);
                if (!card) {
                    card = createCard(block.ownerDocument, entry.video, states);
                    if (group.append) block.appendChild(card);
                    else { tail.parentNode.insertBefore(card, tail.nextSibling); tail = card; }
                }
                entry.links.forEach(function (link) { renderedLinks.set(link, card); });
            });
        });
    }

    global.YouTubeEmbed = { parseUrl: parseUrl, hydrate: hydrate };
})(window);
