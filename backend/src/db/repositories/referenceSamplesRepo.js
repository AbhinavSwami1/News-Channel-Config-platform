const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function createReferenceSample(data) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO metadata_reference_samples (id, category_name, label, reference_data)
    VALUES (?, ?, ?, ?)
  `).run(id, data.category_name, data.label || null, JSON.stringify(data.reference_data || {}));
  return getReferenceSampleById(id);
}

function getReferenceSampleById(id) {
  return db.prepare(`SELECT * FROM metadata_reference_samples WHERE id = ?`).get(id);
}

function getReferenceSamplesByCategory(categoryName) {
  return db.prepare(`
    SELECT * FROM metadata_reference_samples WHERE category_name = ? ORDER BY created_at ASC
  `).all(categoryName);
}

function getAllReferenceSamples() {
  return db.prepare(`SELECT * FROM metadata_reference_samples ORDER BY category_name, created_at ASC`).all();
}

function updateReferenceSample(id, data) {
  const existing = getReferenceSampleById(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE metadata_reference_samples SET
      label = ?,
      reference_data = ?
    WHERE id = ?
  `).run(
    data.label ?? existing.label,
    JSON.stringify(data.reference_data ?? JSON.parse(existing.reference_data || '{}')),
    id
  );
  return getReferenceSampleById(id);
}

function deleteReferenceSample(id) {
  const result = db.prepare(`DELETE FROM metadata_reference_samples WHERE id = ?`).run(id);
  return result.changes > 0;
}

function toParsedView(row) {
  if (!row) return null;
  return { ...row, reference_data: row.reference_data ? JSON.parse(row.reference_data) : {} };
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
