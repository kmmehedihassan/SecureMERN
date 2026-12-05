'use strict';
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    passwordChangedAt: { type: Date, default: Date.now },

    // TOTP secrets are stored encrypted (AES-256-GCM), never in plain text.
    totpSecret: { type: String, required: true },
    totpLastStep: { type: Number }, // last accepted time step (replay protection)
    pendingTotpSecret: { type: String }, // set while rotating the authenticator
    pendingTotpExpires: { type: Date },
    recoveryCodeHashes: { type: [String], default: [] },

    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },

    resetTokenHash: { type: String, index: true, sparse: true },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true },
);

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    email: this.email,
    createdAt: this.createdAt,
    passwordChangedAt: this.passwordChangedAt,
    recoveryCodesRemaining: this.recoveryCodeHashes.length,
  };
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
