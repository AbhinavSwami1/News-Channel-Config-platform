const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function createSample(categoryId, youtubeUrl) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO samples (id, category_id, youtube_url, extraction_status)
    VALUES (?, ?, ?, 'pending')
  `).run(id, categoryId, youtubeUrl);
  return getSampleById(id);
}

function getSampleById(id) {
  return db.prepare(`SELECT * FROM samples WHERE id = ?`).get(id);
}

function getSamplesForCategory(categoryId) {
  return db.prepare(`
    SELECT * FROM samples WHERE category_id = ? ORDER BY created_at ASC
  `).all(categoryId);
}

function updateSampleExtraction(id, { status, videoId, extractedData }) {
  db.prepare(`
    UPDATE samples SET
      extraction_status = ?,
      video_id = ?,
      extracted_data = ?,
      last_analyzed_at = datetime('now'),
      updated_at = datetime('now')
    WHERE id = ?
  `).run(status, videoId, JSON.stringify(extractedData), id);
  return getSampleById(id);
}

function updateSampleOverrides(id, overrides) {
  db.prepare(`
    UPDATE samples SET
      manual_overrides = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(JSON.stringify(overrides), id);
  return getSampleById(id);
}

function deleteSample(id) {
  const result = db.prepare(`DELETE FROM samples WHERE id = ?`).run(id);
  return result.changes > 0;
}

// Merges extracted_data with manual_overrides for the "effective" view
function toEffectiveView(sample) {
  if (!sample) return null;
  const extracted = sample.extracted_data ? JSON.parse(sample.extracted_data) : {};
  const overrides = sample.manual_overrides ? JSON.parse(sample.manual_overrides) : {};
  return {
    id: sample.id,
    category_id: sample.category_id,
    youtube_url: sample.youtube_url,
    video_id: sample.video_id,
    extraction_status: sample.extraction_status,
    last_analyzed_at: sample.last_analyzed_at,
    extracted: extracted,
    overrides: overrides,
    effective: { ...extracted, ...overrides } // overrides win
  };
}

module.exports = {
  createSample,
  getSampleById,
  getSamplesForCategory,
  updateSampleExtraction,
  updateSampleOverrides,
  deleteSample,
  toEffectiveView
};
