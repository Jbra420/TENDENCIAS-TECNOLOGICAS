# Pokédex TAS7 – React + Docker

Aplicación React (Vite) que consume la [PokeAPI](https://pokeapi.co) y muestra 10 Pokémon en tarjetas con su nombre, imagen y descripción. Se empaqueta con un Dockerfile multi-etapa (Node → Nginx) y se levanta con Docker Compose.

## Ejecutar con Docker

```bash
cp .env.example .env          # define VITE_POKEAPI_URL
docker compose up -d --build  # construye la imagen y levanta el contenedor
# abrir http://localhost:8080
docker compose down           # detiene y elimina el contenedor
```

## Ejecutar en modo desarrollo (sin Docker)

```bash
npm install
npm run dev
```
