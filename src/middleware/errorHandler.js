// Error Handler Middleware
const ResponseFormatter = require('../utils/responseFormatter');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
  }

  const { response } = ResponseFormatter.error(message, statusCode);
  res.status(statusCode).json(response);
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
  const { response, statusCode } = ResponseFormatter.error(
    `Route ${req.originalUrl} not found`,
    404
  );
  res.status(statusCode).json(response);
};

module.exports = {
  errorHandler,
  notFoundHandler
};

