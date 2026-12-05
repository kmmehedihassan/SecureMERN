'use strict';
// Typed HTTP error that the central error handler turns into JSON.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
module.exports = { HttpError };
