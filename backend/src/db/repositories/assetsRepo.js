const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function createAsset(data) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO assets (id, client_id, asset_type, file_path, original_name, mime_type, size_bytes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.client_id, data.asset_type, data.file_path, data.original_name, data.mime_type, data.size_bytes);
  return getAssetById(id);
}

function getAssetById(id) {
  return db.prepare(`SELECT * FROM assets WHERE id = ?`).get(id);
}

function getAssetsForClient(clientId) {
  return db.prepare(`SELECT * FROM assets WHERE client_id = ? ORDER BY asset_type, uploaded_at ASC`).all(clientId);
}

function getAssetsForClientByType(clientId, assetType) {
  return db.prepare(`
    SELECT * FROM assets WHERE client_id = ? AND asset_type = ? ORDER BY uploaded_at ASC
  `).all(clientId, assetType);
}

function deleteAsset(id) {
  const result = db.prepare(`DELETE FROM assets WHERE id = ?`).run(id);
  return result.changes > 0;
}

module.exports = {
  createAsset,
  getAssetById,
  getAssetsForClient,
  getAssetsForClientByType,
  deleteAsset
};
