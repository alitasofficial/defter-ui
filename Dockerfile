FROM node:24-alpine AS build
WORKDIR /app
ENV TURBO_TELEMETRY_DISABLED=1
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/demo/package.json ./apps/demo/
COPY apps/docs/package.json ./apps/docs/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile
COPY . .
# Bundle the independent documentation as static assets before Nitro indexes public files.
RUN pnpm --filter @defter/docs build --base /docs/ \
 && cp -R apps/docs/dist apps/demo/public/docs \
 && pnpm --filter @defter/demo build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=80
COPY --from=build --chown=node:node /app/apps/demo/.output ./.output
USER node
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 \
  CMD wget -Y off -q -O /dev/null http://127.0.0.1/healthz || exit 1
CMD ["node", ".output/server/index.mjs"]
