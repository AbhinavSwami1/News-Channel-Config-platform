const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function upsertThumbnails(clientId, items) {
  if (!items || items.length === 0) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const sql = `
      INSERT INTO reference_thumbnails (id, client_id, video_id, title, thumbnail_url, video_url, category, source_type)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (client_id, video_id) DO UPDATE SET
        title = EXCLUDED.title,
        thumbnail_url = EXCLUDED.thumbnail_url,
        video_url = EXCLUDED.video_url,
        category = EXCLUDED.category,
        source_type = EXCLUDED.source_type
    `;
    for (const row of items) {
      await client.query(sql, [
        uuidv4(),
        clientId,
        row.video_id,
        row.title || null,
        row.thumbnail || null,
        row.url || null,
        row.suggested_category || null,
        row.source_type || null
      ]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getThumbnailsForClient(clientId) {
  const res = await pool.query(`
    SELECT * FROM reference_thumbnails
    WHERE client_id = $1
    ORDER BY created_at DESC
  `, [clientId]);
  return res.rows;
}

module.exports = { upsertThumbnails, getThumbnailsForClient };

