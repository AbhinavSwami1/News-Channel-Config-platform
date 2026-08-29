const fs = require('fs');
const path = require('path');
const { pool } = require('./index');

async function runMigrations() {
  const dir = path.join(__dirname, 'migrations');
  if (!fs.existsSync(dir)) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const { rows } = await pool.query('SELECT 1 FROM _migrations WHERE name = $1', [file]);
    if (rows.length > 0) continue;

    const sql = fs.readFileSync(path.join(dir, file), 'utf-8');
    try {
      await pool.query(sql);
    } catch (err) {
      if (!/duplicate column|already exists/i.test(err.message) && err.code !== '42701' && err.code !== '42P07') {
        throw err;
      }
    }
    await pool.query('INSERT INTO _migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [file]);
    console.log(`[migrations] applied ${file}`);
  }
}

module.exports = { runMigrations };

