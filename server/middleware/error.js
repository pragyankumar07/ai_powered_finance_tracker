const ErrorResponse = require('../utils/errorResponse');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log to console for dev
  console.error(err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new ErrorResponse(message, 404);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = new ErrorResponse(message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message);
    error = new ErrorResponse(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = new ErrorResponse(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = new ErrorResponse(message, 401);
  }

  // Stripe errors
  if (err.type === 'StripeCardError') {
    const message = 'Your card was declined';
    error = new ErrorResponse(message, 402);
  }

  if (err.type === 'StripeRateLimitError') {
    const message = 'Too many requests made to the API too quickly';
    error = new ErrorResponse(message, 429);
  }

  if (err.type === 'StripeInvalidRequestError') {
    const message = 'Invalid parameters were supplied to Stripe\'s API';
    error = new ErrorResponse(message, 400);
  }

  if (err.type === 'StripeAPIError') {
    const message = 'An error occurred internally with Stripe\'s API';
    error = new ErrorResponse(message, 500);
  }

  if (err.type === 'StripeConnectionError') {
    const message = 'Some kind of error occurred during the HTTPS communication';
    error = new ErrorResponse(message, 500);
  }

  if (err.type === 'StripeAuthenticationError') {
    const message = 'You probably used an incorrect API key';
    error = new ErrorResponse(message, 401);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;