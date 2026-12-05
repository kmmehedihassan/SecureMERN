'use strict';
const config = require('../config');

function notFound(req, res) {
  res.status(404).json({ message: 'Not found' });
}

function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  const status = err.status || err.statusCode || 500;
  if (status >= 500 && (!config.isTest || process.env.DEBUG_ERRORS)) console.error(err);
  return res.status(status).json({
    message: status >= 500 ? 'Internal server error' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFound, errorHandler };
