'use strict';
const mongoose = require('mongoose');

const loginEventSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  success: { type: Boolean, required: true },
  reason: { type: String }, // e.g. 'password', '2fa', 'locked'
  method: { type: String }, // 'totp' | 'recovery'
  ip: String,
  userAgent: String,
  at: { type: Date, default: Date.now },
});

loginEventSchema.index({ user: 1, at: -1 });
loginEventSchema.index({ at: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 }); // keep 90 days

module.exports = mongoose.models.LoginEvent || mongoose.model('LoginEvent', loginEventSchema);
