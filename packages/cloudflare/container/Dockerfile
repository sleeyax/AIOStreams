FROM node:24-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder

WORKDIR /build

COPY LICENSE ./

# Copy package manifests
COPY package*.json ./
COPY packages/server/package*.json ./packages/server/
COPY packages/core/package*.json ./packages/core/
COPY packages/frontend/package*.json ./packages/frontend/
COPY packages/cloudflare/package*.json ./packages/cloudflare/
COPY pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY pnpm-lock.yaml ./pnpm-lock.yaml

# Install all dependencies (frontend needed for workspace resolution)
RUN pnpm install --frozen-lockfile

# Copy source for core + server only (no frontend build)
COPY tsconfig.*json ./
COPY packages/core ./packages/core
COPY packages/server ./packages/server
COPY scripts ./scripts
COPY resources ./resources

# Build core + server only
RUN pnpm -F core run build && pnpm -F server run build

# Reinstall production dependencies only
RUN rm -rf node_modules packages/core/node_modules packages/server/node_modules
RUN pnpm install --prod --frozen-lockfile

FROM base AS production

LABEL org.opencontainers.image.title="AIOStreams Server (Cloudflare Container)"
LABEL org.opencontainers.image.source="https://github.com/Viren070/AIOStreams"

WORKDIR /app

# Copy workspace structure
COPY --from=builder /build/package*.json /build/LICENSE ./
COPY --from=builder /build/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /build/pnpm-lock.yaml ./pnpm-lock.yaml

# Package manifests
COPY --from=builder /build/packages/core/package.*json ./packages/core/
COPY --from=builder /build/packages/server/package.*json ./packages/server/
COPY --from=builder /build/packages/cloudflare/package.*json ./packages/cloudflare/

# Built files
COPY --from=builder /build/packages/core/dist ./packages/core/dist
COPY --from=builder /build/packages/server/dist ./packages/server/dist
COPY --from=builder /build/packages/server/src/static ./packages/server/dist/static

# Data, resources, scripts
COPY --from=builder /build/resources ./resources
COPY --from=builder /build/scripts ./scripts

# Node modules
COPY --from=builder /build/node_modules ./node_modules
COPY --from=builder /build/packages/core/node_modules ./packages/core/node_modules
COPY --from=builder /build/packages/server/node_modules ./packages/server/node_modules

ENV SERVE_FRONTEND=false
ENV PORT=3000

EXPOSE 3000

CMD ["node", "packages/server/dist/server.js"]
