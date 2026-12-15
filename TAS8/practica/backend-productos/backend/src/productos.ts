import { Router } from 'express'
import { pool } from './db.js'

export const productos = Router()

const COLUMNAS = 'id, nombre, precio::float AS precio, stock, creado_en'
const MAX_INTEGER = 2_147_483_647

interface Producto {
  nombre: string
  precio: number
  stock: number
}

function validar(body: unknown): { datos: Producto } | { errores: string[] } {
  const { nombre, precio, stock } = (body ?? {}) as Record<string, unknown>
  const errores: string[] = []

  if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 100)
    errores.push('nombre: texto obligatorio de hasta 100 caracteres')
  if (typeof precio !== 'number' || precio < 0 || precio > 99_999_999)
    errores.push('precio: número mayor o igual a 0')
  if (!Number.isInteger(stock) || (stock as number) < 0 || (stock as number) > MAX_INTEGER)
    errores.push('stock: entero mayor o igual a 0')

  if (errores.length) return { errores }
  return { datos: { nombre: (nombre as string).trim(), precio: precio as number, stock: stock as number } }
}

// Valida el :id una sola vez para todas las rutas que lo usan.
productos.param('id', (req, res, next, id: string) => {
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > MAX_INTEGER) {
    res.status(400).json({ error: 'El id debe ser un entero positivo' })
    return
  }
  next()
})

// Los valores siempre viajan como parámetros ($1, $2...), nunca concatenados:
// así se evita la inyección SQL.

// READ: todos
productos.get('/', async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM productos ORDER BY id`)
  res.json(rows)
})

// READ: uno
productos.get('/:id', async (req, res) => {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM productos WHERE id = $1`, [req.params.id])
  if (!rows[0]) return void res.status(404).json({ error: 'Producto no encontrado' })
  res.json(rows[0])
})

// CREATE
productos.post('/', async (req, res) => {
  const r = validar(req.body)
  if ('errores' in r) return void res.status(400).json(r)
  const { nombre, precio, stock } = r.datos
  const { rows } = await pool.query(
    `INSERT INTO productos (nombre, precio, stock) VALUES ($1, $2, $3) RETURNING ${COLUMNAS}`,
    [nombre, precio, stock],
  )
  res.status(201).json(rows[0])
})

// UPDATE
productos.put('/:id', async (req, res) => {
  const r = validar(req.body)
  if ('errores' in r) return void res.status(400).json(r)
  const { nombre, precio, stock } = r.datos
  const { rows } = await pool.query(
    `UPDATE productos SET nombre = $1, precio = $2, stock = $3 WHERE id = $4 RETURNING ${COLUMNAS}`,
    [nombre, precio, stock, req.params.id],
  )
  if (!rows[0]) return void res.status(404).json({ error: 'Producto no encontrado' })
  res.json(rows[0])
})

// DELETE
productos.delete('/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM productos WHERE id = $1', [req.params.id])
  if (!rowCount) return void res.status(404).json({ error: 'Producto no encontrado' })
  res.status(204).end()
})
