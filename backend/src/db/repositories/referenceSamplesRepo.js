const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function createReferenceSample(data) {
  const id = uuidv4();
  const res = await pool.query(`
    INSERT INTO metadata_reference_samples (id, category_name, label, reference_data)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `, [id, data.category_name, data.label || null, JSON.stringify(data.reference_data || {})]);
  return res.rows[0] || null;
}

async function getReferenceSampleById(id) {
  const res = await pool.query('SELECT * FROM metadata_reference_samples WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function getReferenceSamplesByCategory(categoryName) {
  const res = await pool.query(`
    SELECT * FROM metadata_reference_samples WHERE category_name = $1 ORDER BY created_at ASC
  `, [categoryName]);
  return res.rows;
}

async function getAllReferenceSamples() {
  const res = await pool.query('SELECT * FROM metadata_reference_samples ORDER BY category_name, created_at ASC');
  return res.rows;
}

async function updateReferenceSample(id, data) {
  const existing = await getReferenceSampleById(id);
  if (!existing) return null;

  let existingRefData = {};
  try {
    existingRefData = typeof existing.reference_data === 'string' ? JSON.parse(existing.reference_data || '{}') : (existing.reference_data || {});
  } catch (e) {}

  const refData = data.reference_data !== undefined ? data.reference_data : existingRefData;

  const res = await pool.query(`
    UPDATE metadata_reference_samples SET
      label = $1,
      reference_data = $2
    WHERE id = $3
    RETURNING *
  `, [
    data.label !== undefined ? data.label : existing.label,
    JSON.stringify(refData),
    id
  ]);

  return res.rows[0] || null;
}

async function deleteReferenceSample(id) {
  const res = await pool.query('DELETE FROM metadata_reference_samples WHERE id = $1', [id]);
  return res.rowCount > 0;
}

function toParsedView(row) {
  if (!row) return null;
  let reference_data = {};
  try {
    reference_data = typeof row.reference_data === 'string' ? JSON.parse(row.reference_data) : (row.reference_data || {});
  } catch (e) {}
  return { ...row, reference_data };
}

module.exports = {
  createReferenceSample,
  getReferenceSampleById,
  getReferenceSamplesByCategory,
  getAllReferenceSamples,
  updateReferenceSample,
  deleteReferenceSample,
  toParsedView
};

