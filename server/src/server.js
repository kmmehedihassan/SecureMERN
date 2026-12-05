'use strict';
const mongoose = require('mongoose');
const config = require('./config');
const { createApp } = require('./app');

async function main() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).syncIndexes()));
  console.info('MongoDB connected');

  const server = createApp().listen(config.port, () => {
    console.info(`SecureMERN listening on port ${config.port} (${config.env})`);
  });

  const shutdown = (signal) => {
    console.info(`${signal} received, shutting down`);
    server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
