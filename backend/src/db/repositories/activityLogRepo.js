const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function logActivity({ userId, username, action, entityType, entityId, clientId, details }) {
  const id = uuidv4();
  await pool.query(`
    INSERT INTO activity_log (id, user_id, username, action, entity_type, entity_id, client_id, details)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `, [
    id,
    userId || null,
    username || 'unknown',
    action,
    entityType,
    entityId || null,
    clientId || null,
    details ? JSON.stringify(details) : null
  ]);
}

async function getActivityForClient(clientId, limit = 100) {
  const res = await pool.query(`
    SELECT * FROM activity_log WHERE client_id = $1 ORDER BY created_at DESC LIMIT $2
  `, [clientId, limit]);
  return res.rows;
}

async function getAllActivity(limit = 200) {
  const res = await pool.query(`
    SELECT * FROM activity_log ORDER BY created_at DESC LIMIT $1
  `, [limit]);
  return res.rows;
}

function toParsedView(row) {
  if (!row) return null;
  let details = null;
  try {
    details = typeof row.details === 'string' ? JSON.parse(row.details) : (row.details || null);
  } catch (e) {}
  return { ...row, details };
}

module.exports = { logActivity, getActivityForClient, getAllActivity, toParsedView };

