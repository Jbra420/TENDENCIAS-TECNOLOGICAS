import express, { type ErrorRequestHandler } from 'express'
import { pool } from './db.js'
import { productos } from './productos.js'

const app = express()
app.use(express.json())

// Comprueba la API y también su conexión con PostgreSQL.
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ estado: 'ok', baseDeDatos: 'conectada' })
  } catch {
    res.status(503).json({ estado: 'error', baseDeDatos: 'sin conexión' })
  }
})

app.use('/productos', productos)

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' })
})

// Express 5 envía aquí también los errores de las funciones async.
const manejarError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: 'Petición no válida' })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'Error interno del servidor' })
}
app.use(manejarError)

const puerto = Number(process.env.PORT ?? 3000)
const servidor = app.listen(puerto, () => console.log(`API escuchando en el puerto ${puerto}`))

// docker stop envía SIGTERM: se cierran las peticiones y conexiones en orden.
process.on('SIGTERM', () => {
  servidor.close(async () => {
    await pool.end()
    process.exit(0)
  })
})
