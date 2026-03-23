const pool = require('../db/pool');

// GET /api/locations?floor=&aisle=
async function getLocations(req, res) {
  const { floor, aisle } = req.query;
  const conditions = [];
  const params = [];

  if (floor)  { params.push(floor);  conditions.push(`floor = $${params.length}`); }
  if (aisle)  { params.push(aisle);  conditions.push(`aisle = $${params.length}`); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  try {
    const { rows } = await pool.query(`
      SELECT l.*,
        COUNT(pl.id) AS product_count
      FROM locations l
      LEFT JOIN product_locations pl ON pl.location_id = l.id
      ${where}
      GROUP BY l.id
      ORDER BY l.floor, l.aisle, l.sub_aisle, l.shelf, l.sequence
    `, params);
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/locations/:id
async function getLocationById(req, res) {
  try {
    const { rows } = await pool.query('SELECT * FROM locations WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Location not found' });

    // Products at this location
    const { rows: products } = await pool.query(`
      SELECT p.id, p.name, p.sku, p.barcode, p.price, p.quantity AS total_qty,
        pl.quantity AS location_qty, pl.notes
      FROM product_locations pl
      JOIN products p ON p.id = pl.product_id
      WHERE pl.location_id = $1
      ORDER BY p.name
    `, [req.params.id]);

    res.json({ data: { ...rows[0], products } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/locations/floors — unique floor list
async function getFloors(req, res) {
  try {
    const { rows } = await pool.query('SELECT DISTINCT floor FROM locations ORDER BY floor');
    res.json({ data: rows.map(r => r.floor) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/locations
async function createLocation(req, res) {
  const { floor, aisle, sub_aisle, shelf, sequence, notes } = req.body;
  if (!floor || !aisle || !shelf || sequence == null)
    return res.status(400).json({ error: 'floor, aisle, shelf, and sequence are required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO locations (floor, aisle, sub_aisle, shelf, sequence, notes)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
    `, [floor, aisle, sub_aisle, shelf, sequence, notes]);
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Location already exists' });
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/locations/:id
async function updateLocation(req, res) {
  const { floor, aisle, sub_aisle, shelf, sequence, notes } = req.body;
  try {
    const { rows } = await pool.query(`
      UPDATE locations SET floor=$1, aisle=$2, sub_aisle=$3, shelf=$4, sequence=$5, notes=$6
      WHERE id=$7 RETURNING *
    `, [floor, aisle, sub_aisle, shelf, sequence, notes, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Location not found' });
    res.json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Location already exists' });
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/locations/:id
async function deleteLocation(req, res) {
  try {
    const { rowCount } = await pool.query('DELETE FROM locations WHERE id=$1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Location not found' });
    res.json({ message: 'Location deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/locations/assign — assign product to location
async function assignProduct(req, res) {
  const { product_id, location_id, quantity, notes } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO product_locations (product_id, location_id, quantity, notes)
      VALUES ($1,$2,$3,$4)
      ON CONFLICT (product_id, location_id) DO UPDATE
        SET quantity=$3, notes=$4
      RETURNING *
    `, [product_id, location_id, quantity || 0, notes]);
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/locations/assign/:product_id/:location_id
async function unassignProduct(req, res) {
  try {
    await pool.query(
      'DELETE FROM product_locations WHERE product_id=$1 AND location_id=$2',
      [req.params.product_id, req.params.location_id]
    );
    res.json({ message: 'Product removed from location' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getLocations, getLocationById, getFloors, createLocation, updateLocation, deleteLocation, assignProduct, unassignProduct };
