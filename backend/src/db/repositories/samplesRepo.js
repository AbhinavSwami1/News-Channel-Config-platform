const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function createSample(categoryId, youtubeUrl) {
  const id = uuidv4();
  const res = await pool.query(`
    INSERT INTO samples (id, category_id, youtube_url, extraction_status)
    VALUES ($1, $2, $3, 'pending')
    RETURNING *
  `, [id, categoryId, youtubeUrl]);
  return res.rows[0] || null;
}

async function getSampleById(id) {
  const res = await pool.query('SELECT * FROM samples WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function getSamplesForCategory(categoryId) {
  const res = await pool.query(`
    SELECT * FROM samples WHERE category_id = $1 ORDER BY created_at ASC
  `, [categoryId]);
  return res.rows;
}

async function updateSampleExtraction(id, { status, videoId, extractedData }) {
  const res = await pool.query(`
    UPDATE samples SET
      extraction_status = $1,
      video_id = $2,
      extracted_data = $3,
      last_analyzed_at = NOW(),
      updated_at = NOW()
    WHERE id = $4
    RETURNING *
  `, [status, videoId, JSON.stringify(extractedData), id]);
  return res.rows[0] || null;
}

async function updateSampleOverrides(id, overrides) {
  const res = await pool.query(`
    UPDATE samples SET
      manual_overrides = $1,
      updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [JSON.stringify(overrides), id]);
  return res.rows[0] || null;
}

async function deleteSample(id) {
  const res = await pool.query('DELETE FROM samples WHERE id = $1', [id]);
  return res.rowCount > 0;
}

// Merges extracted_data with manual_overrides for the "effective" view
function toEffectiveView(sample) {
  if (!sample) return null;
  let extracted = {};
  let overrides = {};
  try {
    extracted = typeof sample.extracted_data === 'string' ? JSON.parse(sample.extracted_data) : (sample.extracted_data || {});
  } catch (e) {}
  try {
    overrides = typeof sample.manual_overrides === 'string' ? JSON.parse(sample.manual_overrides) : (sample.manual_overrides || {});
  } catch (e) {}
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

