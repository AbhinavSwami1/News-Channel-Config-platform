const fs = require('fs');
const path = require('path');
const { db } = require('./index');

function runMigrations() {
  const dir = path.join(__dirname, 'migrations');
  if (!fs.existsSync(dir)) return;

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const already = db.prepare(`SELECT 1 FROM _migrations WHERE name = ?`).get(file);
    if (already) continue;

    const sql = fs.readFileSync(path.join(dir, file), 'utf-8');
    try {
      db.exec(sql);
    } catch (err) {
      if (!/duplicate column/i.test(err.message)) throw err;
    }
    db.prepare(`INSERT INTO _migrations (name) VALUES (?)`).run(file);
    console.log(`[migrations] applied ${file}`);
  }
}

module.exports = { runMigrations };
