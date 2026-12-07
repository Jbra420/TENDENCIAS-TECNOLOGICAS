import { useEffect, useState } from 'react'
import PokemonCard from './components/PokemonCard.jsx'
import { getPokemonList, TOTAL_POKEMON } from './services/pokeapi.js'
import './App.css'

function App() {
  const [pokemons, setPokemons] = useState([])
  const [status, setStatus] = useState('loading') // loading | success | error
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // AbortController cancela las peticiones si el componente se desmonta
    // (por ejemplo, el doble montaje de StrictMode en desarrollo).
    const controller = new AbortController()

    getPokemonList(controller.signal)
      .then((data) => {
        setPokemons(data)
        setStatus('success')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setError(err.message)
        setStatus('error')
      })

    return () => controller.abort()
  }, [attempt])

  const retry = () => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Pokédex TAS7</h1>
        <p>
          {TOTAL_POKEMON} Pokémon consultados en vivo desde la PokeAPI ·
          React + Vite en Docker
        </p>
      </header>

      {status === 'loading' && (
        <p className="status" role="status">Cargando Pokémon…</p>
      )}

      {status === 'error' && (
        <div className="status status--error" role="alert">
          <p>No se pudieron cargar los Pokémon: {error}</p>
          <button type="button" onClick={retry}>Reintentar</button>
        </div>
      )}

      {status === 'success' && (
        <main className="grid" data-testid="pokemon-grid">
          {pokemons.map((pokemon) => (
            <PokemonCard key={pokemon.id} pokemon={pokemon} />
          ))}
        </main>
      )}

      <footer className="footer">
        Juan Bravo · Tendencias Tecnológicas · API: {import.meta.env.VITE_POKEAPI_URL}
      </footer>
    </div>
  )
}

export default App
