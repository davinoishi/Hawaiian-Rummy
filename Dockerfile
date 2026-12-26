# syntax=docker/dockerfile:1

# Node is pinned to an exact patch so a security release is a deliberate rebuild,
# not whatever the floating tag pointed at on the last build. 22.24.0 carries the
# 2026 fixes up to December, including the Brotli decoder bug that express.json() reaches
# through Content-Encoding: br.
#
# --no-audit: an audit inside a build goes to a log nobody reads, and on
# 22 Oct 2026 npm's audit endpoint hung, stalling every npm step at the end.

# ---- Stage 1: build the React/Vite client -> ./public ----
FROM node:22.24.0-bookworm-slim AS client-build
WORKDIR /app
COPY client/package.json client/package-lock.json* ./client/
RUN cd client && npm ci --no-audit --no-fund
COPY client/ ./client/
COPY shared/ ./shared/
RUN cd client && npm run build

# ---- Stage 2: runtime (Express + Socket.IO via tsx) ----
FROM node:22.24.0-bookworm-slim AS runtime
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --include=dev --no-audit --no-fund && npm cache clean --force
COPY tsconfig.json tsconfig.server.json ./
COPY server/ ./server/
COPY shared/ ./shared/
COPY --from=client-build /app/public ./public
RUN mkdir -p data
ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001
CMD ["node", "--import", "tsx", "server/index.ts"]
