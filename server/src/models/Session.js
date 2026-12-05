'use strict';
// One document per signed-in device. The refresh token is opaque and only its
// SHA-256 hash is stored, so a database leak cannot be replayed. Tokens rotate
// on every refresh; presenting an already-rotated token revokes the session.
const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    previousTokenHash: { type: String, index: true, sparse: true },
    ip: String,
    userAgent: String,
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // MongoDB TTL clean-up

module.exports = mongoose.models.Session || mongoose.model('Session', sessionSchema);
