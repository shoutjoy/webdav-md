import { defineConfig, loadEnv } from 'vite';
import { createExaoneProxyMiddleware } from './src/exaoneProxy.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { createWebSearchMiddleware } from './src/webSearchProxy.js';
import { createShareMiddleware } from './src/shareServer.js';
import { createBackupMiddleware } from './src/backupServer.js';
import { createLMStudioServerMiddleware } from './src/lmStudioServer.js';
import { createLocalLlmProxyMiddleware } from './src/localLlmProxy.js';
import { createLemonadeProxyMiddleware } from './src/lemonadeProxy.js';
import { createSystemUsageMiddleware } from './src/systemUsageServer.js';
import { createMdproScriptMiddleware } from './src/mdproScriptServer.js';
import { createLocalLoginMiddleware } from './src/localLoginServer.js';
import { createPublishedLoginMiddleware } from './src/publishedLoginServer.js';

const WEB_DAV_PROXY_PATH = '/__webdav_proxy';
const WEB_DAV_TARGET = 'https://webdav.freemath.synology.me';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  let basePath = env.VITE_BASE_PATH || process.env.VITE_BASE_PATH || '';

  if (!basePath && process.env.GITHUB_REPOSITORY) {
    const repositoryName = process.env.GITHUB_REPOSITORY.split('/')[1];
    const owner = process.env.GITHUB_REPOSITORY_OWNER || process.env.GITHUB_REPOSITORY.split('/')[0];
    if (repositoryName && owner && repositoryName === `${owner}.github.io`) {
      basePath = '/';
    } else if (repositoryName) {
      basePath = `/${repositoryName}/`;
    }
  }

  basePath = basePath || '/';

  return {
    plugins: [
      { name: 'published-login-handoff', configureServer(server) { server.middlewares.use(createPublishedLoginMiddleware()); } },
      { name: 'launcher-local-login', configureServer(server) { server.middlewares.use(createLocalLoginMiddleware()); } },
      react(),
      tailwindcss(),
      {
        name: 'copy-mdpro-runtime',
        configureServer(server) {
          server.middlewares.use(createMdproScriptMiddleware({ base: server.config.base }));
        },
        closeBundle() {
          cpSync(resolve('mdpro'), resolve('dist/mdpro'), { recursive: true, force: true });
        },
      },
      {
        name: 'ai-jena-web-search-proxy',
        configureServer(server) {
          server.middlewares.use(createExaoneProxyMiddleware());
          server.middlewares.use(createSystemUsageMiddleware());
          server.middlewares.use(createLemonadeProxyMiddleware({
            baseUrl: env.LEMONADE_BASE_URL,
            defaultModel: env.LEMONADE_DEFAULT_MODEL,
            defaultImageModel: env.LEMONADE_DEFAULT_IMAGE_MODEL,
          }));
          server.middlewares.use(createLMStudioServerMiddleware());
          server.middlewares.use(createLocalLlmProxyMiddleware());
          server.middlewares.use(createBackupMiddleware());
          server.middlewares.use(createShareMiddleware());
          server.middlewares.use(createWebSearchMiddleware({
            googleApiKey: env.GOOGLE_CUSTOM_SEARCH_API_KEY,
            googleSearchEngineId: env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID,
          }));
        },
        configurePreviewServer(server) {
          server.middlewares.use(createExaoneProxyMiddleware());
          server.middlewares.use(createSystemUsageMiddleware());
          server.middlewares.use(createLemonadeProxyMiddleware({
            baseUrl: env.LEMONADE_BASE_URL,
            defaultModel: env.LEMONADE_DEFAULT_MODEL,
            defaultImageModel: env.LEMONADE_DEFAULT_IMAGE_MODEL,
          }));
          server.middlewares.use(createLMStudioServerMiddleware());
          server.middlewares.use(createLocalLlmProxyMiddleware());
          server.middlewares.use(createBackupMiddleware());
          server.middlewares.use(createShareMiddleware());
          server.middlewares.use(createWebSearchMiddleware({
            googleApiKey: env.GOOGLE_CUSTOM_SEARCH_API_KEY,
            googleSearchEngineId: env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID,
          }));
        },
      },
    ],
    base: basePath,
    server: {
      proxy: {
        [WEB_DAV_PROXY_PATH]: {
          target: WEB_DAV_TARGET,
          changeOrigin: true,
          secure: false,
          timeout: 15000,
          proxyTimeout: 15000,
          rewrite: (path) => path.replace(new RegExp(`^${WEB_DAV_PROXY_PATH}`), '') || '/',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              const destination = proxyReq.getHeader('destination');
              if (typeof destination === 'string') {
                proxyReq.setHeader(
                  'destination',
                  destination.replace(/^https?:\/\/[^/]+\/__webdav_proxy/i, WEB_DAV_TARGET),
                );
              }
            });
          },
        },
      },
    },
  };
});
