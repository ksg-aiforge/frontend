# Production image for the AI Forge frontend (Next.js standalone output).
FROM mirror.gcr.io/library/node:18-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1536
RUN corepack enable && corepack prepare pnpm@8.15.9 --activate
COPY package.json pnpm-lock.yaml ./
# pnpm override `canvas -> link:./scripts/stubs/canvas` needs the stub at install time.
COPY scripts/stubs ./scripts/stubs
RUN pnpm install --frozen-lockfile
COPY . .
# Inlined into the client bundle by `next build`; empty = pure mock.
ARG NEXT_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_DATA_MODE="fixtures"
ENV NEXT_PUBLIC_DATA_MODE=$NEXT_PUBLIC_DATA_MODE
RUN pnpm build

FROM mirror.gcr.io/library/node:18-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
