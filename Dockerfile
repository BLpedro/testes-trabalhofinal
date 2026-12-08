# syntax=docker/dockerfile:1

FROM node:20-slim AS base
WORKDIR /app

# Dependências de compilação para módulos nativos (better-sqlite3), caso não haja prebuild.
FROM base AS builder-base
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./

FROM builder-base AS deps-prod
RUN npm ci --omit=dev && npm cache clean --force

FROM builder-base AS deps-dev
RUN npm ci && npm cache clean --force

# Imagem para execução dos testes (BDD, Fault Injection e Desempenho)
FROM base AS test
RUN apt-get update \
  && apt-get install -y --no-install-recommends tzdata \
  && rm -rf /var/lib/apt/lists/*
ENV TZ=America/Sao_Paulo
COPY --from=deps-dev /app/node_modules ./node_modules
COPY package.json cucumber.js ./
COPY src ./src
COPY tests ./tests
COPY docs ./docs
RUN mkdir -p /app/data && chown -R node:node /app
USER node
CMD ["npm", "run", "fault"]

# Imagem final enxuta da API
FROM base AS production
RUN apt-get update \
  && apt-get install -y --no-install-recommends tzdata \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    PORT=3000 \
    DB_FILE=/app/data/agendafacil.db \
    TZ=America/Sao_Paulo
COPY --from=deps-prod /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "src/server.js"]
