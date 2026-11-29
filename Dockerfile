# Ruko: one small container for the web app, the API and the simulator.
# Build:  docker compose up --build      → http://localhost:3000

FROM node:24-alpine AS deps
WORKDIR /app
RUN npm install -g pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@12.23.0
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S ruko && adduser -S ruko -G ruko
COPY --from=build --chown=ruko:ruko /app/.next/standalone ./
COPY --from=build --chown=ruko:ruko /app/.next/static ./.next/static
COPY --from=build --chown=ruko:ruko /app/public ./public
USER ruko
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server.js"]
