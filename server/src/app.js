'use strict';
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const config = require('./config');
const authRouter = require('./routes/auth');
const accountRouter = require('./routes/account');
const { isEmailEnabled } = require('./utils/mailer');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const DEFAULT_CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

function limiter(enabled, windowMs, limit, message) {
  if (!enabled) return (req, res, next) => next();
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ message }),
  });
}

function createApp({ rateLimit: rateLimitEnabled = config.rateLimit, clientDist = DEFAULT_CLIENT_DIST } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1)); // Render/Heroku-style single proxy hop

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'img-src': ["'self'", 'data:'],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'frame-ancestors': ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  if (config.corsOrigins.length) {
    app.use(
      '/api',
      cors({
        origin: config.corsOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      }),
    );
  }

  app.use(compression());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  const apiLimiter = limiter(rateLimitEnabled, 15 * 60 * 1000, 600, 'Too many requests, please slow down.');
  const authLimiter = limiter(rateLimitEnabled, 15 * 60 * 1000, 20, 'Too many attempts. Please try again in 15 minutes.');
  const sensitiveLimiter = limiter(rateLimitEnabled, 15 * 60 * 1000, 10, 'Too many attempts. Please try again later.');

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      db: mongoose.connection.readyState === 1 ? 'up' : 'down',
      features: { passwordReset: isEmailEnabled(), emailAlerts: isEmailEnabled() },
    });
  });
  app.use('/api', apiLimiter);
  app.use('/api/auth', authRouter({ authLimiter }));
  app.use('/api/account', accountRouter({ sensitiveLimiter }));
  app.use('/api', notFound);

  // Serve the built React app (single origin → no CORS, strict same-site cookies).
  const indexHtml = path.join(clientDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use('/assets', express.static(path.join(clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get('/{*splat}', (req, res) => res.sendFile(indexHtml, { maxAge: 0 }));
  } else {
    app.get('/', (req, res) => res.json({ status: 'ok', message: 'SecureMERN API. Build the client to serve the UI.' }));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
