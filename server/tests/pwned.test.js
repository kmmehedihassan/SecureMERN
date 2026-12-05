const { describe, it, afterEach } = require('node:test');
const { expect } = require('expect');
const crypto = require('node:crypto');
const config = require('../src/config');
const { isPwnedPassword } = require('../src/utils/pwned');

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  config.pwnedCheck = false;
});

function mockRange(password, count) {
  const hash = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
  globalThis.fetch = async (url) => {
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`); // only the prefix is sent
    return { ok: true, text: async () => `AAAAA:3\r\n${hash.slice(5)}:${count}\r\nBBBBB:0` };
  };
}

describe('breached password check', () => {
  it('is skipped when disabled', async () => {
    globalThis.fetch = () => { throw new Error('should not be called'); };
    expect(await isPwnedPassword('anything')).toBe(false);
  });

  it('detects breached passwords via k-anonymity', async () => {
    config.pwnedCheck = true;
    mockRange('Summer2024!!', 42);
    expect(await isPwnedPassword('Summer2024!!')).toBe(true);
    mockRange('Summer2024!!', 0); // padding entries have count 0
    expect(await isPwnedPassword('Summer2024!!')).toBe(false);
  });

  it('fails open on network errors', async () => {
    config.pwnedCheck = true;
    globalThis.fetch = async () => { throw new Error('offline'); };
    expect(await isPwnedPassword('Summer2024!!')).toBe(false);
  });
});
