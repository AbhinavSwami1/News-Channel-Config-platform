const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function upsertThumbnails(clientId, items) {
  const stmt = db.prepare(`
    INSERT INTO reference_thumbnails (id, client_id, video_id, title, thumbnail_url, video_url, category, source_type)
    VALUES (@id, @client_id, @video_id, @title, @thumbnail_url, @video_url, @category, @source_type)
    ON CONFLICT (client_id, video_id) DO UPDATE SET
      title = excluded.title,
      thumbnail_url = excluded.thumbnail_url,
      video_url = excluded.video_url,
      category = excluded.category,
      source_type = excluded.source_type
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      stmt.run({
        id: uuidv4(),
        client_id: clientId,
        video_id: row.video_id,
        title: row.title || null,
        thumbnail_url: row.thumbnail || null,
        video_url: row.url || null,
        category: row.suggested_category || null,
        source_type: row.source_type || null
      });
    }
  });

  insertMany(items);
}

function getThumbnailsForClient(clientId) {
  return db.prepare(`
    SELECT * FROM reference_thumbnails
    WHERE client_id = ?
    ORDER BY created_at DESC
  `).all(clientId);
}

module.exports = { upsertThumbnails, getThumbnailsForClient };
