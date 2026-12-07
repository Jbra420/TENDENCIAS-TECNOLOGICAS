// Capa de acceso a la PokeAPI.
// La URL base NO está escrita en el código: se lee de la variable de entorno
// VITE_POKEAPI_URL, que Vite reemplaza por su valor en el momento de compilar.
const API_URL = (import.meta.env.VITE_POKEAPI_URL ?? '').replace(/\/+$/, '')

export const TOTAL_POKEMON = 10

async function getJson(path, signal) {
  const response = await fetch(`${API_URL}${path}`, { signal })
  if (!response.ok) {
    throw new Error(`La PokeAPI respondió ${response.status} en ${path}`)
  }
  return response.json()
}

// La PokeAPI guarda las descripciones con saltos de línea y caracteres de
// avance de página (\f) heredados de los juegos; se limpian para mostrarlas.
function pickDescription(species) {
  const entries = species.flavor_text_entries ?? []
  const entry =
    entries.find((e) => e.language.name === 'es') ??
    entries.find((e) => e.language.name === 'en')
  return entry
    ? entry.flavor_text.replace(/[\n\f\r]+/g, ' ').replace(/\s{2,}/g, ' ').trim()
    : 'Sin descripción disponible.'
}

async function getPokemon(name, signal) {
  // Los datos del Pokémon (imagen, tipos) y los de su especie (descripción)
  // están en dos endpoints distintos; se piden a la vez.
  const [pokemon, species] = await Promise.all([
    getJson(`/pokemon/${name}`, signal),
    getJson(`/pokemon-species/${name}`, signal),
  ])

  return {
    id: pokemon.id,
    name: pokemon.name,
    image:
      pokemon.sprites.other?.['official-artwork']?.front_default ??
      pokemon.sprites.front_default,
    types: pokemon.types.map((t) => t.type.name),
    description: pickDescription(species),
  }
}

export async function getPokemonList(signal) {
  if (!API_URL) {
    throw new Error('Falta la variable de entorno VITE_POKEAPI_URL.')
  }
  const list = await getJson(`/pokemon?limit=${TOTAL_POKEMON}&offset=0`, signal)
  // Las 10 consultas de detalle se lanzan en paralelo con Promise.all.
  return Promise.all(list.results.map((p) => getPokemon(p.name, signal)))
}
