const { logActivity } = require('../db/repositories/activityLogRepo');

// Call this from any route after req.user is set by requireAuth.
// Usage: logAction(req, { action: 'client.created', entityType: 'client', entityId: client.id, clientId: client.id, details: { name: client.name } })
function logAction(req, { action, entityType, entityId, clientId, details }) {
  try {
    logActivity({
      userId: req.user?.userId,
      username: req.user?.username || 'system',
      action,
      entityType,
      entityId,
      clientId,
      details
    });
  } catch (err) {
    // Never let logging failures break the actual request
    console.error('[activity log] failed to record:', err.message);
  }
}

module.exports = { logAction };
