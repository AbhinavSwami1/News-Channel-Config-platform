const { verifyToken } = require('../services/authService');
const { AppError } = require('./errorHandler');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Not authenticated', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (err) {
    throw new AppError('Invalid or expired session', 401);
  }
}

module.exports = requireAuth;
