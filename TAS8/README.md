# TAS8 – Tendencias Tecnológicas (Semana 8)

**Práctica:** Despliegue de un backend CRUD con PostgreSQL y pgAdmin mediante Docker Compose.

| Carpeta / archivo | Contenido |
|---|---|
| [`INFORME.md`](INFORME.md) | Informe en Markdown (enlace de entrega) |
| [`informe/`](informe) | Informe LaTeX para Overleaf y su PDF |
| [`practica/backend-productos/`](practica/backend-productos) | API, Dockerfiles y `docker-compose.yml` |
| [`capturas/`](capturas) | Capturas de cada paso y el script que exporta las de terminal |

## Ejecución rápida

```bash
cd practica/backend-productos
cp .env.example .env          # y cambia las contraseñas
docker compose up -d --build --wait
```

- API: http://localhost:3000/productos
- pgAdmin: http://localhost:5050 (correo y contraseña del `.env`)

```bash
docker compose down           # detiene y conserva los datos
docker compose down -v        # detiene y borra también los datos
```
