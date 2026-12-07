const TYPE_NAMES = {
  grass: 'Planta',
  poison: 'Veneno',
  fire: 'Fuego',
  flying: 'Volador',
  water: 'Agua',
  bug: 'Bicho',
  normal: 'Normal',
  electric: 'Eléctrico',
}

function PokemonCard({ pokemon }) {
  const { id, name, image, types, description } = pokemon

  return (
    <article className={`card card--${types[0]}`}>
      <span className="card__number">#{String(id).padStart(3, '0')}</span>
      <div className="card__image">
        <img src={image} alt={`Ilustración de ${name}`} loading="lazy" />
      </div>
      <h2 className="card__name">{name}</h2>
      <ul className="card__types">
        {types.map((type) => (
          <li key={type} className={`type type--${type}`}>
            {TYPE_NAMES[type] ?? type}
          </li>
        ))}
      </ul>
      <p className="card__description">{description}</p>
    </article>
  )
}

export default PokemonCard
