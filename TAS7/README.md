# TAS7 – Tendencias Tecnológicas (Semana 7)

**Práctica:** Dockerizar una app de tarjetas (React + PokeAPI) con Dockerfile multi-etapa y Docker Compose.

| Carpeta / archivo | Contenido |
|---|---|
| [`INFORME.md`](INFORME.md) | Informe de la práctica en Markdown (enlace de entrega) |
| [`informe/`](informe) | Informe LaTeX con la plantilla para Overleaf y su PDF compilado |
| [`practica/pokemon-cards/`](practica/pokemon-cards) | Código de la aplicación, Dockerfile, `.dockerignore` y `docker-compose.yml` |
| [`capturas/`](capturas) | Capturas de pantalla de cada paso (01–20) |

## Ejecución rápida

```bash
cd practica/pokemon-cards
cp .env.example .env
docker compose up -d --build   # http://localhost:8080
docker compose down
```
