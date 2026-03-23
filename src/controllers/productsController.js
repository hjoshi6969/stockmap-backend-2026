const pool = require('../db/pool');

// GET /api/products?search=&category_id=&low_stock=&active=
async function getProducts(req, res) {
  const { search, category_id, low_stock, active = 'true', limit = 50, offset = 0 } = req.query;
  const conditions = ['1=1'];
  const params = [];

  if (active !== 'all') {
    params.push(active === 'true');
    conditions.push(`p.active = $${params.length}`);
  }
  if (category_id) {
    params.push(category_id);
    conditions.push(`p.category_id = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length} OR p.barcode ILIKE $${params.length})`);
  }
  if (low_stock === 'true') {
    conditions.push('p.quantity <= p.low_stock_threshold');
  }

  try {
    const { rows } = await pool.query(`
      SELECT
        p.*,
        c.name AS category_name,
        (p.quantity <= p.low_stock_threshold) AS is_low_stock,
        COUNT(pl.id) AS location_count
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN product_locations pl ON pl.product_id = p.id
      WHERE ${conditions.join(' AND ')}
      GROUP BY p.id, c.name
      ORDER BY p.name
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*) FROM products p WHERE ${conditions.join(' AND ')}`, params
    );

    res.json({ data: rows, total: parseInt(countRows[0].count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/products/:id
async function getProductById(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT p.*, c.name AS category_name,
        (p.quantity <= p.low_stock_threshold) AS is_low_stock
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = $1
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'Product not found' });

    // Get locations
    const { rows: locs } = await pool.query(`
      SELECT pl.*, l.floor, l.aisle, l.sub_aisle, l.shelf, l.sequence
      FROM product_locations pl
      JOIN locations l ON l.id = pl.location_id
      WHERE pl.product_id = $1
    `, [req.params.id]);

    res.json({ data: { ...rows[0], locations: locs } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/products/barcode/:barcode
async function getByBarcode(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT p.*, c.name AS category_name,
        (p.quantity <= p.low_stock_threshold) AS is_low_stock
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.barcode = $1 OR p.sku = $1
    `, [req.params.barcode]);

    if (!rows.length) return res.status(404).json({ error: 'Product not found' });

    const { rows: locs } = await pool.query(`
      SELECT pl.*, l.floor, l.aisle, l.sub_aisle, l.shelf, l.sequence
      FROM product_locations pl
      JOIN locations l ON l.id = pl.location_id
      WHERE pl.product_id = $1
    `, [rows[0].id]);

    res.json({ data: { ...rows[0], locations: locs } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/products
async function createProduct(req, res) {
  const { name, sku, barcode, category_id, description, price, cost, quantity, low_stock_threshold, unit, supplier, image_url } = req.body;
  if (!name || !sku) return res.status(400).json({ error: 'name and sku are required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO products (name, sku, barcode, category_id, description, price, cost, quantity, low_stock_threshold, unit, supplier, image_url)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *
    `, [name, sku, barcode, category_id, description, price || 0, cost || 0, quantity || 0, low_stock_threshold || 10, unit || 'each', supplier, image_url]);
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'SKU or barcode already exists' });
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/products/:id
async function updateProduct(req, res) {
  const { name, sku, barcode, category_id, description, price, cost, quantity, low_stock_threshold, unit, supplier, image_url, active } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE products SET
        name=$1, sku=$2, barcode=$3, category_id=$4, description=$5,
        price=$6, cost=$7, quantity=$8, low_stock_threshold=$9,
        unit=$10, supplier=$11, image_url=$12, active=$13,
        updated_at=NOW()
      WHERE id=$14 RETURNING *
    `, [name, sku, barcode, category_id, description, price, cost, quantity, low_stock_threshold, unit, supplier, image_url, active ?? true, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'SKU or barcode already exists' });
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/products/:id
async function deleteProduct(req, res) {
  try {
    const { rowCount } = await pool.query('DELETE FROM products WHERE id=$1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/products/low-stock
async function getLowStock(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT p.*, c.name AS category_name,
        (p.low_stock_threshold - p.quantity) AS units_needed
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.quantity <= p.low_stock_threshold AND p.active = TRUE
      ORDER BY (p.quantity::float / NULLIF(p.low_stock_threshold,0)) ASC
    `);
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getProducts, getProductById, getByBarcode, createProduct, updateProduct, deleteProduct, getLowStock };
