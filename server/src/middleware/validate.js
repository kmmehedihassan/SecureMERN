'use strict';
const { validationResult, body } = require('express-validator');
const { isPwnedPassword } = require('../utils/pwned');

// A short deny-list of the most common passwords that pass the length rule.
const COMMON_PASSWORDS = new Set([
  '1234567890', '0123456789', '1234567890a', 'qwertyuiop', 'password1', 'password12',
  'password123', 'password1234', 'iloveyou123', 'qwerty1234', 'qwerty12345', 'abc1234567',
  '1q2w3e4r5t', 'q1w2e3r4t5', 'letmein123', 'welcome123', 'admin12345', 'passw0rd123',
]);

// Stop the request with a 400 listing field errors if any validator failed.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return res.status(400).json({
    message: result.array()[0].msg,
    errors: result.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

// Reusable field rules. `isString()` first guarantees operator-injection
// payloads such as { "$gt": "" } are rejected before reaching MongoDB.
const rules = {
  email: () =>
    body('email').isString().withMessage('A valid email is required').bail().trim().toLowerCase().isEmail().withMessage('A valid email is required').isLength({ max: 254 }),
  newPassword: (field = 'password') =>
    body(field)
      .isString()
      .withMessage('Password is required')
      .bail()
      .isLength({ min: 10, max: 128 })
      .withMessage('Password must be 10–128 characters')
      .custom((value, { req }) => {
        const lower = value.toLowerCase();
        const local = String(req.body.email || '').split('@')[0].toLowerCase();
        if (COMMON_PASSWORDS.has(lower)) throw new Error('This password is too common');
        if (local.length >= 4 && lower.includes(local)) throw new Error('Password must not contain your email name');
        if (new Set(lower).size < 4) throw new Error('Password is too repetitive');
        return true;
      })
      .bail()
      .custom(async (value) => {
        if (await isPwnedPassword(value)) {
          throw new Error('This password has appeared in a data breach. Please choose a different one.');
        }
        return true;
      }),
  password: (field = 'password') =>
    body(field).isString().withMessage('Password is required').bail().isLength({ min: 1, max: 128 }).withMessage('Password is required'),
  code: (field = 'code') =>
    body(field).isString().withMessage('Authentication code is required').bail().trim().isLength({ min: 6, max: 20 }).withMessage('Invalid authentication code'),
};

module.exports = { validate, rules };
