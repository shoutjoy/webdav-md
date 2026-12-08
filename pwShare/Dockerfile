FROM node:24-bookworm-slim AS build
WORKDIR /app/pwShare/service
COPY pwShare/service/package.json pwShare/service/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY pwShare/service/build.mjs ./
COPY pwShare/service/static ./static
COPY mdpro/js/math_render/math_render.js /app/mdpro/js/math_render/math_render.js
COPY mdpro/vendor/mathjax/tex-mml-svg.min.js mdpro/vendor/mathjax/LICENSE /app/mdpro/vendor/mathjax/
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/pwShare/service/static ./static
COPY pwShare/service/server.mjs ./server.mjs
RUN mkdir /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "--input-type=module", "-e", "const r = await fetch('http://127.0.0.1:8080/healthz'); if (!r.ok) process.exit(1)"]
CMD ["node", "server.mjs"]
