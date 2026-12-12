'use strict';

const CACHE_PREFIX = 'md-viewer-pwa-';
const CACHE_VERSION = '20261212-cloud-tokens-merged-1';
const STATIC_CACHE = CACHE_PREFIX + 'static-' + CACHE_VERSION;
const RUNTIME_CACHE = CACHE_PREFIX + 'runtime-' + CACHE_VERSION;
const MAX_RUNTIME_ENTRIES = 80;
const CORE_ASSETS = [
  './js/model-token-settings.js?v=20261212-cloud-2',
  './js/cloud-provider-catalog.js?v=20261212-1',
  './js/editor/dictation.js?v=20261212-1',
  './css/dictation.css?v=20261212-1',
  './js/editor/character-count.js?v=20261212-1',
  './css/character-count.css?v=20261212-1',
  './js/command/at-command-menu.js?dictation=20261212-1&characterCount=20261212-1&jena=20261209-2&v=20260725-2',
  './css/youtube-embed.css?v=20261209-2',
  './js/render/youtube-embed.js?v=20261209-2',
  './css/document-scrollbar.css?v=20261207-1',
  './js/document-scrollbar.js?v=20261207-1',
  './',
  './index.html',
  './css/style.css',
  './css/tailwind-static.css',
  './js/app.js',
  './js/jena-background.js?v=20261211-2',
  './js/jena-image-actions.js?v=20261209-1',
  './css/jena-background.css?v=20261209-5',
  './js/math_render/math-image-renderer.html?v=20261207-1',
  './vendor/mathjax/tex-mml-svg.min.js',
  './imageDB/image_insert.js?v=20261207-image-clear-1',
  './js/jena-math-result.js?v=20261207-hwp-1',
  './rHwp/tex-equation.mjs?v=20261207-hwp-1',
  './rHwp/tex-equation.mjs',
  './rHwp/vendor/katex/katex.mjs',
  './js/mermaid/mermaid-extensions.js?v=20261207-3',
  './js/mermaid/mermaid-editor/ai-quality.js?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/skills/xy-chart/SKILL.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/manifest.json?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/general.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/flowchart.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/sequence.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/class.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/state.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/er.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/gantt.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/pie.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/mindmap.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/journey.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/git.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/quadrant.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/sankey.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/block.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/packet.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/kanban.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/architecture.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/requirement.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/c4.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/xychart.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/radar.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/treemap.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/treeview.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/venn.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/ishikawa.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/wardley.md?v=20261207-grammar-1',
  './js/mermaid/mermaid-editor/references/timeline.md?v=20261207-grammar-1',
  './js/viewmode/table-csv.js?v=20261207-1',
  './js/mermaid/appearance-panel.js?v=20261125-8',
  './js/mermaid/appearance-xy.js?v=20261207-2',
  './js/mermaid/appearance-source.js?v=20261207-scoped-source-3',
  './js/mermaid/appearance-custom.js?v=20261125-11',
  './js/mermaid/appearance-custom2.js?v=20261125-9',
  './js/mermaid/appearance-content.js?v=20261125-9',
  './js/mermaid/appearance-types.js?v=20261125-3',
  './AI_App/aiChat/reasoning-settings.js',
  './Apps/PWA/manifest.webmanifest',
  './Apps/PWA/icons/icon.svg',
  './Apps/PWA/icons/icon-maskable.svg',
  './Apps/PWA/pwa-settings.css',
  './Apps/PWA/pwa-settings.js'
];

async function cacheCoreAssets() {
  const cache = await caches.open(STATIC_CACHE);
  await Promise.all(CORE_ASSETS.map(async function (asset) {
    try {
      await cache.add(new Request(asset, { cache: 'reload' }));
    } catch (error) {
      console.warn('[MD Viewer PWA] Core asset cache skipped:', asset, error);
    }
  }));
}

async function removeOldCaches(includeCurrent) {
  const keys = await caches.keys();
  const targets = keys.filter(function (key) {
    return key.startsWith(CACHE_PREFIX)
      && (includeCurrent || (key !== STATIC_CACHE && key !== RUNTIME_CACHE));
  });
  await Promise.all(targets.map(function (key) { return caches.delete(key); }));
  return targets.length;
}

async function matchCachedAsset(request) {
  return (await caches.match(request)) || (await caches.match(request, { ignoreSearch: true }));
}

async function cacheLatestRuntimeAsset(request, response) {
  const cache = await caches.open(RUNTIME_CACHE);
  const requestUrl = new URL(request.url);
  const keys = await cache.keys();
  const obsolete = keys.filter(function (cachedRequest) {
    const cachedUrl = new URL(cachedRequest.url);
    return cachedUrl.origin === requestUrl.origin
      && cachedUrl.pathname === requestUrl.pathname
      && cachedUrl.search !== requestUrl.search;
  });
  await Promise.all(obsolete.map(function (cachedRequest) { return cache.delete(cachedRequest); }));
  await cache.put(request, response);

  const currentKeys = await cache.keys();
  const overflow = Math.max(0, currentKeys.length - MAX_RUNTIME_ENTRIES);
  await Promise.all(currentKeys.slice(0, overflow).map(function (cachedRequest) {
    return cache.delete(cachedRequest);
  }));
}

self.addEventListener('install', function (event) {
  event.waitUntil(cacheCoreAssets().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(removeOldCaches(false).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(function (response) {
      if (response && response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(STATIC_CACHE).then(function (cache) {
          return cache.put('./index.html', copy);
        }));
      }
      return response;
    }).catch(async function () {
      return (await caches.match(request, { ignoreSearch: true }))
        || (await caches.match('./index.html'))
        || Response.error();
    }));
    return;
  }

  const cacheableDestination = ['script', 'style', 'font'].includes(request.destination);
  if (!cacheableDestination) return;

  event.respondWith((async function () {
    const cached = await matchCachedAsset(request);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        event.waitUntil(cacheLatestRuntimeAsset(request, response.clone()));
      }
      return response;
    } catch (error) {
      return cached || Response.error();
    }
  })());
});

self.addEventListener('message', function (event) {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'REFRESH_PWA_CACHE') {
    event.waitUntil((async function () {
      const removed = await removeOldCaches(true);
      await cacheCoreAssets();
      if (event.source && event.source.postMessage) {
        event.source.postMessage({ type: 'PWA_CACHE_REFRESHED', removed: removed });
      }
    })());
  }
});
