import { extractSafeErrorCode, sanitizeErrorMessage } from '../db/pool.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON body from express.json()
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON request body.',
    });
  }

  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const errorCode = statusCode === 500 ? extractSafeErrorCode(err) : null;

  console.error('[api] Unhandled error:', errorCode || statusCode, sanitizeErrorMessage(err));

  if (statusCode === 500) {
    return res.status(500).json({
      error: 'Internal server error.',
      error_code: errorCode,
    });
  }

  return res.status(statusCode).json({
    error: err.message,
  });
}
