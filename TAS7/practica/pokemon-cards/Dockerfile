# =========================================================
# Etapa 1: build — compila la aplicación React con Node
# =========================================================
FROM node:22-alpine AS build

WORKDIR /app

# Primero solo los manifiestos: si no cambian, Docker reutiliza
# la capa de dependencias en las siguientes construcciones.
COPY package.json package-lock.json ./
RUN npm ci

# Luego el código fuente
COPY . .

# Vite incrusta las variables VITE_* en el JavaScript al compilar,
# por eso la URL de la API se recibe como argumento de construcción.
ARG VITE_POKEAPI_URL
ENV VITE_POKEAPI_URL=${VITE_POKEAPI_URL}
RUN test -n "$VITE_POKEAPI_URL" || (echo "ERROR: falta VITE_POKEAPI_URL" && exit 1)

RUN npm run build

# =========================================================
# Etapa 2: runtime — sirve los archivos estáticos con Nginx
# =========================================================
FROM nginx:1.29-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf

# De la etapa anterior solo se copia la carpeta dist; Node, el código
# fuente y node_modules no llegan a la imagen final.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
