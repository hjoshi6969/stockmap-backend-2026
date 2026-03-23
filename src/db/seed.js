const pool = require('./pool');

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Categories
    const catRes = await client.query(`
      INSERT INTO categories (name, description) VALUES
        ('Electronics',    'Electronic devices and accessories'),
        ('Tools',          'Hand tools and power tools'),
        ('Office Supplies','Stationery and office equipment'),
        ('Cleaning',       'Cleaning products and supplies'),
        ('Safety',         'Safety equipment and PPE'),
        ('Packaging',      'Boxes, tape, and shipping supplies')
      ON CONFLICT (name) DO NOTHING
      RETURNING id, name
    `);
    const cats = catRes.rows;

    // Locations — 2 floors, multiple aisles
    const locationDefs = [
      { floor: 'Floor 1', aisle: 'A', sub_aisle: 'A1', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 1', aisle: 'A', sub_aisle: 'A1', shelf: 'Middle', sequence: 2 },
      { floor: 'Floor 1', aisle: 'A', sub_aisle: 'A1', shelf: 'Bottom', sequence: 3 },
      { floor: 'Floor 1', aisle: 'A', sub_aisle: 'A2', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 1', aisle: 'A', sub_aisle: 'A2', shelf: 'Middle', sequence: 2 },
      { floor: 'Floor 1', aisle: 'B', sub_aisle: 'B1', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 1', aisle: 'B', sub_aisle: 'B1', shelf: 'Middle', sequence: 2 },
      { floor: 'Floor 1', aisle: 'B', sub_aisle: 'B2', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 2', aisle: 'C', sub_aisle: 'C1', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 2', aisle: 'C', sub_aisle: 'C1', shelf: 'Middle', sequence: 2 },
      { floor: 'Floor 2', aisle: 'C', sub_aisle: 'C2', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 2', aisle: 'D', sub_aisle: 'D1', shelf: 'Top',    sequence: 1 },
      { floor: 'Floor 2', aisle: 'D', sub_aisle: 'D1', shelf: 'Bottom', sequence: 2 },
    ];

    const locIds = [];
    for (const l of locationDefs) {
      const r = await client.query(
        `INSERT INTO locations (floor, aisle, sub_aisle, shelf, sequence)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (floor, aisle, sub_aisle, shelf, sequence) DO NOTHING
         RETURNING id`,
        [l.floor, l.aisle, l.sub_aisle, l.shelf, l.sequence]
      );
      if (r.rows[0]) locIds.push(r.rows[0].id);
    }

    // Products
    const productDefs = [
      { name: 'USB-C Hub 7-Port',          sku: 'ELEC-001', barcode: '012345678901', cat: 'Electronics',    price: 49.99,  cost: 22.00, qty: 45,  threshold: 10 },
      { name: 'Wireless Mouse',            sku: 'ELEC-002', barcode: '012345678902', cat: 'Electronics',    price: 29.99,  cost: 12.00, qty: 80,  threshold: 15 },
      { name: 'Mechanical Keyboard',       sku: 'ELEC-003', barcode: '012345678903', cat: 'Electronics',    price: 119.99, cost: 55.00, qty: 8,   threshold: 10 },
      { name: 'HDMI Cable 2m',             sku: 'ELEC-004', barcode: '012345678904', cat: 'Electronics',    price: 14.99,  cost: 4.00,  qty: 120, threshold: 20 },
      { name: 'Laptop Stand Adjustable',   sku: 'ELEC-005', barcode: '012345678905', cat: 'Electronics',    price: 39.99,  cost: 18.00, qty: 5,   threshold: 8  },
      { name: 'Hammer 16oz',               sku: 'TOOL-001', barcode: '012345678910', cat: 'Tools',          price: 24.99,  cost: 10.00, qty: 30,  threshold: 5  },
      { name: 'Screwdriver Set 12pc',      sku: 'TOOL-002', barcode: '012345678911', cat: 'Tools',          price: 34.99,  cost: 14.00, qty: 22,  threshold: 5  },
      { name: 'Tape Measure 25ft',         sku: 'TOOL-003', barcode: '012345678912', cat: 'Tools',          price: 19.99,  cost: 7.00,  qty: 18,  threshold: 5  },
      { name: 'Level 24-inch',             sku: 'TOOL-004', barcode: '012345678913', cat: 'Tools',          price: 29.99,  cost: 12.00, qty: 3,   threshold: 5  },
      { name: 'Ballpoint Pens Box 50',     sku: 'OFFC-001', barcode: '012345678920', cat: 'Office Supplies', price: 12.99, cost: 4.00,  qty: 200, threshold: 30 },
      { name: 'A4 Paper Ream 500',         sku: 'OFFC-002', barcode: '012345678921', cat: 'Office Supplies', price: 9.99,  cost: 4.50,  qty: 150, threshold: 25 },
      { name: 'Sticky Notes 12-pack',      sku: 'OFFC-003', barcode: '012345678922', cat: 'Office Supplies', price: 8.99,  cost: 3.00,  qty: 7,   threshold: 10 },
      { name: 'All-Purpose Cleaner 1L',    sku: 'CLEN-001', barcode: '012345678930', cat: 'Cleaning',       price: 6.99,  cost: 2.50,  qty: 60,  threshold: 15 },
      { name: 'Microfibre Cloths 10pk',    sku: 'CLEN-002', barcode: '012345678931', cat: 'Cleaning',       price: 14.99, cost: 5.00,  qty: 35,  threshold: 10 },
      { name: 'Safety Glasses Clear',      sku: 'SAFE-001', barcode: '012345678940', cat: 'Safety',         price: 9.99,  cost: 3.50,  qty: 4,   threshold: 10 },
      { name: 'Hi-Vis Vest',               sku: 'SAFE-002', barcode: '012345678941', cat: 'Safety',         price: 19.99, cost: 7.00,  qty: 12,  threshold: 5  },
      { name: 'Nitrile Gloves Box 100',    sku: 'SAFE-003', barcode: '012345678942', cat: 'Safety',         price: 16.99, cost: 6.00,  qty: 9,   threshold: 10 },
      { name: 'Cardboard Boxes 12x12x12', sku: 'PACK-001', barcode: '012345678950', cat: 'Packaging',      price: 2.99,  cost: 0.80,  qty: 500, threshold: 50 },
      { name: 'Packing Tape 6-roll',       sku: 'PACK-002', barcode: '012345678951', cat: 'Packaging',      price: 11.99, cost: 4.00,  qty: 80,  threshold: 15 },
      { name: 'Bubble Wrap Roll 10m',      sku: 'PACK-003', barcode: '012345678952', cat: 'Packaging',      price: 18.99, cost: 7.00,  qty: 25,  threshold: 10 },
    ];

    const productIds = [];
    for (const p of productDefs) {
      const cat = cats.find(c => c.name === p.cat);
      const r = await client.query(
        `INSERT INTO products (name, sku, barcode, category_id, price, cost, quantity, low_stock_threshold, supplier)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (sku) DO NOTHING
         RETURNING id`,
        [p.name, p.sku, p.barcode, cat?.id, p.price, p.cost, p.qty, p.threshold, pick(['Grainger', 'Staples', 'Amazon Business', 'Local Supplier', 'Direct Import'])]
      );
      if (r.rows[0]) productIds.push(r.rows[0].id);
    }

    // Assign each product to 1-2 random locations
    for (const pid of productIds) {
      const numLocs = rand(1, 2);
      const usedLocs = new Set();
      for (let i = 0; i < numLocs; i++) {
        let locId;
        do { locId = pick(locIds); } while (usedLocs.has(locId));
        usedLocs.add(locId);
        await client.query(
          `INSERT INTO product_locations (product_id, location_id, quantity)
           VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
          [pid, locId, rand(1, 50)]
        );
      }
    }

    await client.query('COMMIT');
    console.log(`✅ Seed complete — ${productIds.length} products, ${locIds.length} locations`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}
seed();
