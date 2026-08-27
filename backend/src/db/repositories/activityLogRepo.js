const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function logActivity({ userId, username, action, entityType, entityId, clientId, details }) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activity_log (id, user_id, username, action, entity_type, entity_id, client_id, details)
    VALUES (@id, @user_id, @username, @action, @entity_type, @entity_id, @client_id, @details)
  `).run({
    id,
    user_id: userId || null,
    username: username || 'unknown',
    action,
    entity_type: entityType,
    entity_id: entityId || null,
    client_id: clientId || null,
    details: details ? JSON.stringify(details) : null
  });
}

function getActivityForClient(clientId, limit = 100) {
  return db.prepare(`
    SELECT * FROM activity_log WHERE client_id = ? ORDER BY created_at DESC LIMIT ?
  `).all(clientId, limit);
}

function getAllActivity(limit = 200) {
  return db.prepare(`
    SELECT * FROM activity_log ORDER BY created_at DESC LIMIT ?
  `).all(limit);
}

function toParsedView(row) {
  return { ...row, details: row.details ? JSON.parse(row.details) : null };
}

module.exports = { logActivity, getActivityForClient, getAllActivity, toParsedView };
