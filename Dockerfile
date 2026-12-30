FROM node:24-bookworm-slim AS base
WORKDIR /game
COPY package*.json ./
COPY apps/client/package.json apps/client/
COPY apps/server/package.json apps/server/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY tsconfig.base.json .
COPY packages/shared packages/shared
RUN npm run build -w shared

FROM base AS server
COPY apps/server apps/server
CMD ["npm","start","-w","server"]

FROM base AS client
COPY apps/client apps/client
CMD ["npm","start","-w","client"]

FROM server AS compiled
RUN npm run build -w server && npm prune --omit=dev -w server -w shared

FROM node:24-bookworm-slim AS api
WORKDIR /game
ENV NODE_ENV=production
COPY --from=compiled /game/node_modules node_modules
COPY --from=compiled /game/apps/server apps/server
COPY --from=compiled /game/packages/shared packages/shared
USER node
CMD ["node","apps/server/dist/index.js"]

FROM client AS static
RUN npm run build -w client

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=static /game/apps/client/dist /srv
