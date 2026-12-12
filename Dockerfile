# ==========================================
# 1. BASE
# ==========================================
# Node 26 = línea LTS activa (Lithium). Versión exacta para builds
# reproducibles; idealmente fijar también el digest (@sha256:...).
FROM node:26.15.0-alpine AS base

WORKDIR /app


# ==========================================
# 2. DEPS
# ==========================================
FROM base AS deps

# .npmrc: ignore-scripts, min-release-age, save-exact
COPY package.json package-lock.json .npmrc ./

RUN npm ci --ignore-scripts --no-audit --no-fund


# ==========================================
# 3. PROD-DEPS
# ==========================================
FROM base AS production-deps

COPY package.json package-lock.json .npmrc ./

RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
    && npm cache clean --force


# ==========================================
# 4. BUILDER
# ==========================================
FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules

COPY . .

ENV NODE_ENV=production

RUN npm run build


# ==========================================
# 5. RUNNER
# ==========================================
FROM base AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5173

# package.json (type: module) necesario para server/*.js
COPY package.json ./

# Dependencias únicamente de producción
COPY --from=production-deps /app/node_modules ./node_modules

# Build React Router
COPY --from=builder /app/build ./build

# Public
COPY --from=builder /app/public ./public

# Servidor completo
COPY --from=builder /app/server ./server

# No correr como root
USER node

EXPOSE 5173

# node directo (sin npm) para que las señales (SIGTERM de Cloud Run) lleguen al proceso
CMD ["node", "server/server.js"]
