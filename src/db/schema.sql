-- StockMap Schema

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Locations (floor → aisle → sub_aisle → shelf → sequence)
CREATE TABLE IF NOT EXISTS locations (
  id          SERIAL PRIMARY KEY,
  floor       VARCHAR(50) NOT NULL,
  aisle       VARCHAR(50) NOT NULL,
  sub_aisle   VARCHAR(50),
  shelf       VARCHAR(50) NOT NULL,
  sequence    INT NOT NULL,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (floor, aisle, sub_aisle, shelf, sequence)
);

-- Products
CREATE TABLE IF NOT EXISTS products (
  id                  SERIAL PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  sku                 VARCHAR(100) NOT NULL UNIQUE,
  barcode             VARCHAR(100) UNIQUE,
  category_id         INT REFERENCES categories(id) ON DELETE SET NULL,
  description         TEXT,
  price               NUMERIC(10,2) NOT NULL DEFAULT 0,
  cost                NUMERIC(10,2) DEFAULT 0,
  quantity            INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  unit                VARCHAR(50) DEFAULT 'each',
  supplier            VARCHAR(150),
  image_url           TEXT,
  active              BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Product ↔ Location (a product can be in multiple locations)
CREATE TABLE IF NOT EXISTS product_locations (
  id          SERIAL PRIMARY KEY,
  product_id  INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id INT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  quantity    INT NOT NULL DEFAULT 0,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (product_id, location_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_sku        ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_barcode    ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category   ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active     ON products(active);
CREATE INDEX IF NOT EXISTS idx_product_loc_product ON product_locations(product_id);
CREATE INDEX IF NOT EXISTS idx_product_loc_location ON product_locations(location_id);
CREATE INDEX IF NOT EXISTS idx_locations_floor     ON locations(floor);
