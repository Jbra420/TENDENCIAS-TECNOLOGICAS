# TAS8 – Despliegue de un backend con base de datos local

**Asignatura:** Tendencias Tecnológicas · **Semana:** 8  
**Autor:** Juan Alejandro Bravo Peñarreta · jabravo.2@sudamericano.edu.ec  
**Institución:** Instituto Tecnológico Particular Sudamericano  
**Fecha:** 14 de diciembre de 2026

> Versión en PDF: [`informe/TAS8_informe.pdf`](informe/TAS8_informe.pdf) · Código: [`practica/backend-productos`](practica/backend-productos)

## Introducción

En la semana 7 empaqueté una aplicación que funcionaba sola. Esta semana el reto es distinto: un backend necesita una base de datos, y la base de datos necesita conservar su información aunque el contenedor desaparezca. Ya no se trata de un contenedor, sino de varios que deben encontrarse, esperarse y arrancar en orden.

La práctica consiste en automatizar ese despliegue con Docker Compose. El resultado son tres servicios: **PostgreSQL**, **pgAdmin** para administrarlo y una **API REST** con el CRUD de una tabla de productos. Todo se levanta con un solo comando.

Los objetivos fueron:

- Crear PostgreSQL y pgAdmin con sus volúmenes y su red.
- Desarrollar un backend con las cuatro operaciones CRUD sobre una tabla.
- Construir la imagen del backend y conectarla con la base de datos mediante variables de entorno.
- Investigar las construcciones multi-stage, aplicarlas y medir si de verdad mejoran la imagen.

## Marco Teórico

### Volúmenes

Lo que un contenedor escribe en su sistema de archivos se pierde cuando se elimina. Un volumen es un espacio de almacenamiento que administra Docker y que existe por separado del contenedor, por lo que los datos sobreviven aunque este se borre y se vuelva a crear [1].

### Redes y nombres de servicio

Compose conecta los servicios a una red propia y registra cada uno en un DNS interno con su nombre. Por eso el backend se conecta al host `db` y no a una dirección IP, que puede cambiar en cada arranque [2].

### Orden de arranque

Que un contenedor esté encendido no significa que su programa esté listo. PostgreSQL tarda unos segundos en aceptar conexiones. Compose permite esperar ese momento combinando un `healthcheck` con la condición `service_healthy` [3].

### Construcciones multi-stage

Un Dockerfile multi-stage tiene varias instrucciones `FROM`. Cada una inicia una etapa, y con `COPY --from` se pasan a la siguiente solo los archivos necesarios. Las herramientas de compilación se quedan en las etapas intermedias y no llegan a la imagen final [4]. Además, BuildKit puede ejecutar en paralelo las etapas que no dependen entre sí.

## Metodología

Trabajé en macOS con Docker Desktop (Docker 29.1.2). Las figuras de terminal son la salida real de cada comando, exportada a imagen con el script `capturas/captura.py`; cuando una salida es muy larga, la propia imagen indica cuántas líneas se omitieron. Las de pgAdmin son capturas del navegador.

### Paso 1: Base de datos y pgAdmin

Definí ambos servicios en `docker-compose.yml`. Este es el de PostgreSQL:

```yaml
db:
  image: postgres:17-alpine
  environment:
    POSTGRES_USER: ${POSTGRES_USER:?Define POSTGRES_USER en .env}
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Define POSTGRES_PASSWORD en .env}
    POSTGRES_DB: ${POSTGRES_DB:?Define POSTGRES_DB en .env}
  volumes:
    - postgres_data:/var/lib/postgresql/data
    - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
  ports:
    - "127.0.0.1:${DB_PORT:-5435}:5432"
  networks: [tas8_red]
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U $$POSTGRES_USER -d $$POSTGRES_DB"]
```

El archivo `init.sql` crea la tabla `productos` e inserta tres registros. La imagen oficial lo ejecuta solo la primera vez, cuando el volumen está vacío [5]. Para pgAdmin monté un `servers.json` que deja el servidor ya registrado [6]; solo falta escribir la contraseña, que no se guarda en ese archivo.

### Paso 2: Variables de entorno

Las credenciales y los puertos están en `.env`, que Git ignora. Al repositorio sube únicamente `.env.example`, con valores de muestra. Si falta una variable obligatoria, Compose se detiene e indica cuál es.

### Paso 3: Backend con CRUD

Desarrollé la API con Node.js, Express y TypeScript. Estas son sus rutas:

| Método | Ruta | Operación | Respuesta |
|---|---|---|---|
| POST | `/productos` | Crear | 201 |
| GET | `/productos` | Listar todos | 200 |
| GET | `/productos/:id` | Consultar uno | 200 o 404 |
| PUT | `/productos/:id` | Actualizar | 200 o 404 |
| DELETE | `/productos/:id` | Eliminar | 204 o 404 |
| GET | `/health` | Estado de la API y de la base | 200 o 503 |

Los valores se envían a PostgreSQL como parámetros (`$1`, `$2`) y nunca concatenados en el texto de la consulta, lo que evita la inyección SQL [7].

### Paso 4: Primera imagen, de una sola etapa

Empecé por la versión directa, `Dockerfile.simple`: instala todo, compila y ejecuta en la misma imagen.

![Construcción de la imagen de una sola etapa](capturas/01-construir-una-etapa.png)

### Paso 5: Imagen multi-stage

Después la separé en etapas. Una compila TypeScript, otra instala solo las dependencias de producción y la última reúne ambos resultados:

```dockerfile
FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./

FROM base AS build
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM base AS deps
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/index.js"]
```

![Construcción multi-stage con Docker Compose](capturas/02-construir-multistage.png)

### Paso 6: Levantar el entorno

Agregué el servicio `backend` al mismo `docker-compose.yml` y levanté todo con `docker compose up -d`.

![Creación de la red, los volúmenes y los contenedores](capturas/03-levantar-entorno.png)

## Justificación de las decisiones técnicas

Había varias formas de resolver la práctica. Esta tabla resume lo que elegí y lo que descarté:

| Aspecto | Elegido | Descartado | Motivo |
|---|---|---|---|
| Lenguaje | TypeScript | JavaScript | Detecta errores al compilar y da sentido real a separar etapas |
| Acceso a datos | `pg` con SQL | ORM (Prisma, Sequelize) | Una sola tabla no justifica otra capa |
| Imagen base | `node:22-alpine` | `node:22` | Más ligera y suficiente: no hay módulos nativos |
| Persistencia | Volumen con nombre | Carpeta del equipo | Evita problemas de permisos entre sistemas |
| Arranque | `service_healthy` | `depends_on` simple | Espera a que PostgreSQL acepte conexiones |
| Usuario | `node` | `root` | Menos privilegios si alguien vulnera la API |
| Puertos | Solo `127.0.0.1` | Todas las interfaces | Nadie más en la red accede a la base |

**Esperar a la base de datos.** Con un `depends_on` simple, Compose solo garantiza el orden en que se encienden los contenedores. La API podría recibir peticiones antes de que PostgreSQL esté listo y responder con errores. Con el `healthcheck`, el backend no arranca hasta que la base responde.

**El host es `db`, no `localhost`.** Dentro de un contenedor, `localhost` es el propio contenedor. Desde mi equipo uso `localhost:5435`, pero el backend y pgAdmin usan `db:5432`, el nombre del servicio y su puerto interno.

**Puerto 5435.** En mi equipo el 5432 ya lo ocupa una instalación local de PostgreSQL. Cambié solo el puerto publicado; dentro de la red sigue siendo el 5432.

**Dos etapas de dependencias.** Podría compilar y luego borrar las dependencias de desarrollo en la misma imagen, pero no serviría de mucho: cada instrucción crea una capa y lo borrado sigue ocupando espacio en la anterior. Instalarlas en etapas separadas evita que lleguen a existir en la imagen final.

## Resultados

### Estado de los servicios

Los tres contenedores quedaron activos y la ruta `/health` confirmó la conexión con la base de datos.

![Servicios activos y conexión con la base de datos](capturas/04-estado-servicios.png)

### Operaciones CRUD

Probé cada operación con `curl`. Primero listé los productos iniciales, creé una webcam y la consulté:

![Crear y leer productos](capturas/05-crud-crear-leer.png)

Luego la actualicé, eliminé el producto 2 y comprobé que ya no existía:

![Actualizar y eliminar productos](capturas/06-crud-actualizar-eliminar.png)

También envié datos incorrectos a propósito. La API responde con un mensaje claro en lugar de fallar:

![Respuestas ante datos no válidos](capturas/07-validaciones.png)

### Red y volúmenes

Los tres contenedores comparten la red y existen los dos volúmenes. La consulta directa en PostgreSQL devuelve los mismos datos que la API:

![Red, volúmenes y consulta directa en PostgreSQL](capturas/08-red-y-volumenes.png)

### Conexión desde pgAdmin

Entré a pgAdmin en `localhost:5050` y me conecté al servidor registrado:

![pgAdmin conectado a PostgreSQL](capturas/11-pgadmin-conectado.jpg)

Al consultar la tabla aparecen los cambios hechos desde la API, lo que confirma que ambos trabajan sobre la misma base:

![Consulta de la tabla productos en pgAdmin](capturas/12-pgadmin-consulta.jpg)

### Persistencia

Eliminé los contenedores con `docker compose down` y los volví a crear. Los datos seguían ahí, incluida la webcam que había agregado:

![Los datos sobreviven a la eliminación de los contenedores](capturas/09-persistencia.png)

Además detuve solo PostgreSQL: `/health` respondió 503 sin que la API se cayera, y volvió a 200 cuando la base regresó.

### ¿Cuánto mejora el multi-stage?

| Medida | Una etapa | Multi-stage | Reducción |
|---|---|---|---|
| Tamaño en disco | 311 MB | 241 MB | 23 % |
| Tamaño comprimido | 83,1 MB | 62,0 MB | 25 % |
| `node_modules` | 37,6 MB | 5,3 MB | 86 % |
| Código fuente en la imagen | Sí | No | – |
| Usuario que ejecuta | `root` | `node` | – |

![Comparación del contenido de ambas imágenes](capturas/10-comparacion-imagenes.png)

La reducción total es menor que en la semana 7 y tiene explicación: allí la imagen final ya no necesitaba Node.js, y aquí sí, porque es quien ejecuta la API. Casi todo lo que queda es la imagen base; lo que el multi-stage elimina es lo que yo había agregado de más.

### Detención del entorno

Al terminar detuve todo. Los volúmenes se conservan; para borrarlos también habría que usar `docker compose down -v`.

![Entorno detenido con los volúmenes conservados](capturas/13-detener-entorno.png)

## Conclusiones

- El despliegue quedó automatizado: un solo comando crea la red, los volúmenes, la base de datos, pgAdmin y la API, en el orden correcto.
- El volumen separa la vida de los datos de la vida del contenedor. Lo comprobé eliminando los contenedores y recuperando la misma información.
- Un contenedor encendido no es lo mismo que un servicio listo. El `healthcheck` resuelve esa diferencia.
- El multi-stage redujo la imagen un 23 % en disco y dejó fuera el compilador y el código fuente. El beneficio depende del proyecto: es mayor cuando la imagen final no necesita el entorno de ejecución.
- Como mejora futura agregaría autenticación a la API, pruebas automáticas y un sistema de migraciones, porque `init.sql` no se vuelve a ejecutar si la tabla cambia.

## Referencias

1. Docker Inc., "Volumes" – https://docs.docker.com/engine/storage/volumes/
2. Docker Inc., "Networking in Compose" – https://docs.docker.com/compose/how-tos/networking/
3. Docker Inc., "Control startup and shutdown order in Compose" – https://docs.docker.com/compose/how-tos/startup-order/
4. Docker Inc., "Multi-stage builds" – https://docs.docker.com/build/building/multi-stage/
5. Docker Hub, "postgres: Official Image" – https://hub.docker.com/_/postgres
6. pgAdmin, "Container Deployment" – https://www.pgadmin.org/docs/pgadmin4/latest/container_deployment.html
7. node-postgres, "Queries" – https://node-postgres.com/features/queries
