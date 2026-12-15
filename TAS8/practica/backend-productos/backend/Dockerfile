# ---------- Base común ----------
FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./

# ---------- Etapa 1: compila TypeScript (dependencias completas) ----------
FROM base AS build
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Etapa 2: solo dependencias de producción ----------
FROM base AS deps
RUN npm ci --omit=dev

# ---------- Etapa 3: imagen final ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

# La imagen de Node ya incluye el usuario "node", sin privilegios de root.
USER node
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "dist/index.js"]
