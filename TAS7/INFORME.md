# TAS7 – Dockerizar una app de tarjetas con Dockerfile

**Asignatura:** Tendencias Tecnológicas · **Semana:** 7  
**Autor:** Juan Alejandro Bravo Peñarreta · jabravo.2@sudamericano.edu.ec  
**Institución:** Instituto Tecnológico Particular Sudamericano  
**Fecha:** 6 de diciembre de 2026

> Versión en PDF (plantilla LaTeX para Overleaf): [`informe/TAS7_informe.pdf`](informe/TAS7_informe.pdf) · Código: [`practica/pokemon-cards`](practica/pokemon-cards)

---

## 1. Introducción

Una aplicación debería funcionar igual en mi equipo, en el de un compañero y en un servidor. En la práctica no siempre pasa: cambian las versiones de Node.js, las dependencias o la configuración, y aparece el clásico *"en mi máquina sí funciona"*. Docker resuelve ese problema empaquetando la aplicación con todo lo que necesita en una imagen que se ejecuta igual en cualquier lugar.

En esta práctica desarrollé una aplicación web con **React** que consume la **PokeAPI** y muestra **exactamente 10 Pokémon** en tarjetas con su nombre, imagen y descripción. La URL base de la API no está escrita en el código: la gestioné con variables de entorno en un archivo `.env`. Después empaqueté la solución con un **Dockerfile multi-etapa** y la desplegué en mi equipo con **Docker Compose**.

Además de describir los pasos, explico **por qué elegí cada herramienta y qué alternativas descarté** (sección 4), porque casi todo en esta práctica se puede hacer de varias formas y no todas son igual de correctas.

### Objetivos

1. Inicializar un proyecto React e instalar sus dependencias base.
2. Configurar la URL de la PokeAPI en un `.env` local y en un `.env.example`.
3. Desarrollar la interfaz que consulta 10 Pokémon y los muestra en tarjetas.
4. Crear un `.dockerignore` que excluya dependencias, compilaciones previas y archivos de entorno.
5. Redactar un Dockerfile multi-etapa que compile la app con la variable de entorno y la sirva con un servidor web ligero.
6. Orquestar el servicio con Docker Compose, pasar la variable a la construcción y exponer el puerto.
7. Construir y ejecutar el contenedor, validar las 10 tarjetas en el navegador y detener el entorno.

---

## 2. Marco teórico (resumen)

| Concepto | Qué es |
|---|---|
| **Imagen** | Plantilla de solo lectura formada por capas con todo lo necesario para ejecutar la app. |
| **Contenedor** | Una imagen en ejecución, aislada del resto del sistema. |
| **Dockerfile** | Receta (`FROM`, `COPY`, `RUN`, `CMD`…) para construir una imagen. |
| **Multi-etapa** | Varias etapas `FROM` en un Dockerfile; a la imagen final solo pasa lo necesario con `COPY --from`. |
| **.dockerignore** | Lista de archivos que no se envían a Docker al construir (como `.gitignore`). |
| **Docker Compose** | Archivo YAML que describe cómo construir y ejecutar los servicios; lee automáticamente el `.env`. |
| **Variables `VITE_*`** | Vite las reemplaza por su valor **al compilar**; quedan escritas dentro del JavaScript generado. |

---

## 3. Desarrollo paso a paso

Trabajé en mi Mac con Node.js 22.20, npm y Docker Desktop (Docker 29.1.2).

### Paso 1 – Crear el proyecto React

Creé el proyecto `pokemon-cards` con la plantilla de React de Vite e instalé sus dependencias.

![Creación del proyecto con Vite](capturas/01-crear-proyecto-vite.png)
![npm install](capturas/02-npm-install.png)

### Paso 2 – Variables de entorno

Creé `.env` (local, no se sube al repositorio) y `.env.example` (sí se sube, para que quien clone el proyecto sepa qué variable definir).

```env
VITE_POKEAPI_URL=https://pokeapi.co/api/v2
```

![Archivos .env y .env.example](capturas/03-variables-entorno.png)

### Paso 3 – Interfaz de la aplicación

Separé la lógica en tres archivos:

- **`src/services/pokeapi.js`** – lee la URL de `import.meta.env.VITE_POKEAPI_URL`, pide la lista de los 10 primeros Pokémon y, en paralelo, el detalle y la especie de cada uno. La descripción se toma en español (o en inglés si no existe) y se limpia de saltos de línea.
- **`src/App.jsx`** – maneja los estados de carga, éxito y error, con botón de reintentar.
- **`src/components/PokemonCard.jsx`** – dibuja cada tarjeta: número, imagen oficial, nombre, tipos en español y descripción.

![Servicio de la PokeAPI](capturas/04-servicio-pokeapi.png)
![App.jsx](capturas/05-app-jsx.png)
![PokemonCard.jsx](capturas/06-pokemon-card.png)

Antes de dockerizar comprobé que compila con `npm run build`:

![npm run build](capturas/07-npm-run-build.png)

### Paso 4 – `.dockerignore`

Excluye `node_modules` (se instala dentro del contenedor), `dist` (se genera limpio) y los `.env` locales (permitiendo solo `.env.example`).

![.dockerignore](capturas/08-dockerignore.png)

### Paso 5 – Dockerfile multi-etapa

- **Etapa `build`** (`node:22-alpine`): copia `package*.json`, ejecuta `npm ci`, copia el código, recibe `VITE_POKEAPI_URL` como `ARG`, valida que no esté vacía y ejecuta `npm run build`.
- **Etapa `runtime`** (`nginx:1.29-alpine`): copia solo la carpeta `dist` y la configuración de Nginx, expone el puerto 80 y define un `HEALTHCHECK`.

![Dockerfile](capturas/09-dockerfile.png)

La configuración de Nginx activa gzip, cachea los archivos con *hash* de `/assets` y redirige cualquier ruta a `index.html` (aplicación de una sola página):

![nginx.conf](capturas/10-nginx-conf.png)

### Paso 6 – Docker Compose

Compose lee `VITE_POKEAPI_URL` del `.env` y la pasa al Dockerfile como argumento de construcción (si falta, se detiene con un error claro). Publica el puerto 80 del contenedor en el **8080** del equipo.

```yaml
services:
  pokemon-cards:
    build:
      context: .
      args:
        VITE_POKEAPI_URL: ${VITE_POKEAPI_URL:?Define VITE_POKEAPI_URL en el archivo .env}
    image: tas7/pokemon-cards:1.0
    container_name: tas7-pokemon-cards
    ports:
      - "8080:80"
    restart: unless-stopped
```

![docker-compose.yml](capturas/11-docker-compose.png)
![Estructura del proyecto](capturas/12-estructura-proyecto.png)

### Paso 7 – Construir, ejecutar, validar y detener

```bash
docker compose build      # construir la imagen
docker compose up -d      # levantar el contenedor
docker compose ps         # comprobar que está "healthy"
# abrir http://localhost:8080
docker compose down       # detener y eliminar el entorno
```

En el paso `6/7` de la construcción se ve que la URL llegó desde el `.env`:

![docker compose build](capturas/13-docker-compose-build.png)
![docker compose up y ps](capturas/15-docker-compose-up.png)

---

## 4. ¿Por qué lo hice así y no de otra forma?

| Aspecto | Elegido | Alternativa descartada | Motivo |
|---|---|---|---|
| Framework | React + Vite | Angular / Create React App | Una sola vista no necesita la estructura de Angular; CRA está obsoleto |
| Paso de la URL | `ARG` en la etapa de build | `environment` en tiempo de ejecución | Vite incrusta la variable al compilar |
| Dockerfile | Multi-etapa | Una sola etapa con Node | La imagen final no lleva Node ni dependencias |
| Servidor web | Nginx Alpine | `vite preview` / `serve` | Servidor de producción, ligero y estable |
| Dependencias | `npm ci` | `npm install` | Instala exactamente lo del `package-lock.json` |
| Imágenes base | `alpine` con versión fija | `latest` | Más pequeñas y construcciones reproducibles |
| Orquestación | Docker Compose | `docker build` + `docker run` | Configuración escrita y versionada |
| Peticiones | Paralelas (`Promise.all`) | Una por una | 20 peticiones tardan lo que la más lenta |

**React y no Angular.** La app es una sola pantalla con una lista de tarjetas. Angular brilla en aplicaciones grandes con rutas, formularios y servicios; aquí esa estructura no se aprovecharía. Además, el enunciado habla de "compilar la aplicación React". Usé Vite porque Create React App fue declarado obsoleto y Vite es hoy la opción recomendada.

**La URL como argumento de construcción (la decisión más importante).** Lo intuitivo sería poner la variable en `environment:` del Compose, como se hace con una base de datos. Pero eso **no funciona** en una app React compilada: el navegador no puede leer las variables del contenedor. Vite sustituye `import.meta.env.VITE_POKEAPI_URL` por el texto de la URL **durante `npm run build`**. Cuando el contenedor arranca, el JavaScript ya está hecho y Nginx solo entrega archivos. Por eso la cadena correcta es:

```
.env → build.args (Compose) → ARG (Dockerfile) → npm run build
```

Lo comprobé buscando la URL dentro del JavaScript del contenedor (figura 19). La desventaja es que cambiar la URL obliga a reconstruir la imagen; existe la alternativa de generar un archivo de configuración al arrancar el contenedor, pero aquí no aporta nada porque la URL de la PokeAPI no cambia.

**Multi-etapa y no una sola etapa.** Con una sola etapa, la imagen final llevaría Node, npm, el código y `node_modules` solo para servir tres archivos estáticos. Con dos etapas, la de compilación se descarta y sobre Nginx solo se añaden **270 kB**. La imagen final pesa **25,9 MB** comprimida: se descarga más rápido y tiene menos programas que puedan ser atacados.

**Nginx y no el servidor de Vite.** La documentación de Vite aclara que `vite dev` y `vite preview` no son para producción, y `serve` obligaría a mantener Node en la imagen. Nginx está hecho para servir archivos estáticos y con pocas líneas añadí compresión, caché y soporte de SPA.

**`npm ci`, Alpine y versiones fijas.** `npm ci` instala exactamente lo del *lockfile*, así la construcción es la misma hoy y dentro de un mes. Por la misma razón fijé `node:22-alpine` y `nginx:1.29-alpine` en vez de `latest`. Copiar primero `package*.json` y después el código permite que Docker reutilice la capa de dependencias si solo cambia el código.

**Compose y no `docker run`.** Los comandos largos hay que recordarlos y escribirlos igual cada vez. Compose deja todo escrito en un archivo del repositorio y lee el `.env` solo. Cualquiera puede clonar, copiar `.env.example` a `.env` y ejecutar `docker compose up`. Usé el puerto 8080 para no chocar con servicios que suelen ocupar el 80 o el 5173 de Vite.

---

## 5. Resultados

### Validación en el navegador

En `http://localhost:8080` se cargan las 10 tarjetas, de Bulbasaur (#001) a Caterpie (#010), con imagen, nombre, tipos y descripción en español.

![Aplicación en localhost:8080](capturas/16-app-navegador.png)
![Las 10 tarjetas](capturas/17-diez-tarjetas.png)

Como una captura puede engañar, lo confirmé desde la consola del navegador: hay exactamente 10 tarjetas y las 10 imágenes cargaron.

![Validación en la consola](capturas/18-validacion-consola.png)

### Verificaciones

| Verificación | Evidencia | Resultado |
|---|---|---|
| La imagen se construye con la URL del `.env` | Paso 6/7 de `docker compose build` | ✅ |
| El contenedor está activo y sano | `docker compose ps` → `Up (healthy)` | ✅ |
| Nginx responde en el puerto 8080 | `curl -I` → `HTTP/1.1 200 OK` | ✅ |
| Se muestran exactamente 10 tarjetas | Consola: 10 tarjetas y 10 imágenes | ✅ |
| La URL quedó incrustada al compilar | `grep` en el JavaScript generado | ✅ |
| La imagen final no tiene Node.js ni `.env` | `which node` y búsqueda de `.env` | ✅ |
| Tamaño de la imagen final | 25,9 MB comprimida (92,1 MB en disco) | ✅ |
| El entorno se detiene al finalizar | `docker compose down` | ✅ |

![Imagen y capas](capturas/14-imagen-docker.png)
![Verificación del contenedor](capturas/19-verificacion-contenedor.png)

### Detención del entorno

`docker compose down` detuvo y eliminó el contenedor y la red; después, `localhost:8080` ya no responde.

![docker compose down](capturas/20-docker-compose-down.png)

---

## 6. Conclusiones

- La aplicación React consume la PokeAPI y muestra exactamente 10 Pokémon en tarjetas; lo validé en el navegador con la app corriendo dentro del contenedor.
- Manejar la URL con variables de entorno separa la configuración del código; `.env.example` documenta qué hace falta sin exponer valores locales.
- Lo que más aprendí: en Vite las variables `VITE_*` se fijan **al compilar**, así que en Docker deben llegar como **argumento de construcción**, no como variable del contenedor.
- El Dockerfile multi-etapa deja una imagen final mínima (Nginx + archivos estáticos, 25,9 MB) sin Node.js, código fuente ni dependencias.
- `.dockerignore` hace la construcción más rápida y evita que `node_modules` o `.env` terminen en la imagen.
- Docker Compose convierte todo el ciclo en tres comandos reproducibles: `build`, `up` y `down`.

**Trabajo futuro:** permitir cambiar la URL sin reconstruir (configuración generada al arrancar), añadir paginación y publicar la imagen en Docker Hub.

---

## Cómo ejecutarlo

```bash
cd practica/pokemon-cards
cp .env.example .env
docker compose up -d --build
# abrir http://localhost:8080
docker compose down
```

## Referencias

1. D. Merkel, "Docker: Lightweight Linux Containers for Consistent Development and Deployment", *Linux Journal*, n.º 239, 2014.
2. Docker Inc., "What is Docker?" – https://docs.docker.com/get-started/docker-overview/
3. Docker Inc., "Multi-stage builds" – https://docs.docker.com/build/building/multi-stage/
4. Docker Inc., "Build context: .dockerignore files" – https://docs.docker.com/build/concepts/context/
5. Docker Inc., "Docker Compose overview" – https://docs.docker.com/compose/
6. Vite, "Env Variables and Modes" – https://vite.dev/guide/env-and-mode
7. React – https://react.dev/
8. PokéAPI, documentación v2 – https://pokeapi.co/docs/v2
9. NGINX, documentación – https://nginx.org/en/docs/
