import pg from 'pg'

function requerida(nombre: string): string {
  const valor = process.env[nombre]
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`)
  return valor
}

// Un pool reutiliza conexiones en lugar de abrir una nueva por petición.
export const pool = new pg.Pool({
  host: requerida('DB_HOST'),
  port: Number(process.env.DB_PORT ?? 5432),
  user: requerida('DB_USER'),
  password: requerida('DB_PASSWORD'),
  database: requerida('DB_NAME'),
})

// Sin este manejador, un corte de la base detendría el proceso.
pool.on('error', (err) => console.error('Error en conexión inactiva:', err.message))
