# ============================================
# Stage 1: backend (TS -> JS)
# ============================================
FROM node:20-alpine AS backend-builder
WORKDIR /app

COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ============================================
# Stage 2: frontend (Vue -> dist)
# ============================================
FROM node:20-alpine AS frontend-builder
WORKDIR /frontend

COPY frontend-vue/package*.json ./
RUN npm install --no-audit --no-fund

COPY frontend-vue/ ./
RUN npm run build

# ============================================
# Stage 3: runtime (backend + собранный Vue)
# ============================================
FROM node:20-alpine
WORKDIR /app

RUN mkdir -p /app/frontend/uploads && chown -R node:node /app

USER node

COPY --chown=node:node package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=backend-builder --chown=node:node /app/dist ./dist
COPY --chown=node:node frontend ./frontend

# Собранный Vue кладём ПОВЕРХ старого frontend/
# Точка в конце источника = содержимое dist/, не папка
COPY --from=frontend-builder --chown=node:node /frontend/dist/. ./frontend/

EXPOSE 3000
CMD ["node", "dist/server.js"]
