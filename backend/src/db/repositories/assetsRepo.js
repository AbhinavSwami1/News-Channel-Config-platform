const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function createAsset(data) {
  const id = uuidv4();
  const res = await pool.query(`
    INSERT INTO assets (id, client_id, asset_type, file_path, original_name, mime_type, size_bytes)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `, [id, data.client_id, data.asset_type, data.file_path, data.original_name, data.mime_type, data.size_bytes]);
  return res.rows[0] || null;
}

async function getAssetById(id) {
  const res = await pool.query('SELECT * FROM assets WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function getAssetsForClient(clientId) {
  const res = await pool.query(`
    SELECT * FROM assets WHERE client_id = $1 ORDER BY asset_type, uploaded_at ASC
  `, [clientId]);
  return res.rows;
}

async function getAssetsForClientByType(clientId, assetType) {
  const res = await pool.query(`
    SELECT * FROM assets WHERE client_id = $1 AND asset_type = $2 ORDER BY uploaded_at ASC
  `, [clientId, assetType]);
  return res.rows;
}

async function deleteAsset(id) {
  const res = await pool.query('DELETE FROM assets WHERE id = $1', [id]);
  return res.rowCount > 0;
}

module.exports = {
  createAsset,
  getAssetById,
  getAssetsForClient,
  getAssetsForClientByType,
  deleteAsset
};

