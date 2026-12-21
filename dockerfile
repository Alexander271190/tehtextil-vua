# ---- Stage 1: build (с devDependencies, для tsc) ----
FROM node:20-alpine AS builder
WORKDIR /app

# lock-файл нужен для npm ci. Если lock ещё не сгенерирован —
# сделай `npm install` локально один раз, он появится.
COPY package*.json ./
RUN npm install --no-audit --no-fund

# tsconfig + исходники
COPY tsconfig.json ./
COPY src ./src

RUN npm run build

# ---- Stage 2: runtime (только prod-deps) ----
FROM node:20-alpine
WORKDIR /app

# Директория uploads + права для node
RUN mkdir -p /app/frontend/uploads && chown -R node:node /app

USER node

# prod-зависимости
COPY --chown=node:node package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# артефакты сборки
COPY --from=builder --chown=node:node /app/dist ./dist

# фронт (SSR мета + статика) — КРИТИЧНО, без этой строки /  и /tovar/* отдадут пустой HTML
COPY --chown=node:node frontend ./frontend

EXPOSE 3000
CMD ["node", "dist/server.js"]
