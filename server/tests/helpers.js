const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const totp = require('../src/utils/totp');
const { decrypt } = require('../src/utils/crypto');

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(mongoose.modelNames().map((n) => mongoose.model(n).syncIndexes()));
}

async function disconnect() {
  await mongoose.disconnect();
  await mongo?.stop();
}

async function clear() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

const PASSWORD = 'Correct-Horse-Battery-9';

/** Current TOTP code for a stored user, optionally one step ahead to avoid replay rejection. */
async function codeFor(email, offsetSteps = 0) {
  const user = await User.findOne({ email });
  const { generateSync } = require('otplib');
  const secret = decrypt(user.totpSecret);
  return generateSync({ secret, epoch: Math.floor(Date.now() / 1000) + offsetSteps * 30 });
}

function register(app, email = 'alice@example.com', password = PASSWORD) {
  return request(app).post('/api/auth/register').send({ email, password });
}

/** Register + login; returns an agent holding the refresh cookie and the access token. */
async function signIn(app, email = 'alice@example.com', password = PASSWORD) {
  const reg = await register(app, email, password);
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password, code: await codeFor(email) });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, token: res.body.accessToken, body: res.body, recoveryCodes: reg.body.recoveryCodes };
}

module.exports = { connect, disconnect, clear, createApp, register, signIn, codeFor, PASSWORD, totp };
