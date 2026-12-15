-- PostgreSQL ejecuta este archivo solo la primera vez, cuando el volumen está vacío.
CREATE TABLE IF NOT EXISTS productos (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(100)   NOT NULL,
  precio     NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
  stock      INTEGER        NOT NULL DEFAULT 0 CHECK (stock >= 0),
  creado_en  TIMESTAMPTZ    NOT NULL DEFAULT now()
);

INSERT INTO productos (nombre, precio, stock) VALUES
  ('Teclado mecánico', 45.90, 12),
  ('Mouse inalámbrico', 18.50, 30),
  ('Monitor 24 pulgadas', 139.99, 7);
