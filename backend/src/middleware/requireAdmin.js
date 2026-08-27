const { AppError } = require('./errorHandler');

// Must run AFTER requireAuth (needs req.user already set)
function requireAdmin(req, res, next) {
  if (!req.user || !req.user.is_admin) {
    throw new AppError('Admin access required', 403);
  }
  next();
}

module.exports = requireAdmin;
