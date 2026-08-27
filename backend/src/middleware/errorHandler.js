// Centralized error handler so every route can just throw/next(err)
// instead of writing try/catch response boilerplate everywhere.

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  if (statusCode === 500) {
    console.error('[unhandled error]', err);
  }
  res.status(statusCode).json({
    error: {
      message: err.message || 'Internal server error',
      status: statusCode
    }
  });
}

module.exports = { AppError, notFoundHandler, errorHandler };