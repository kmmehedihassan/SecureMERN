const { describe, it } = require('node:test');
const { expect } = require('expect');
const { encrypt, decrypt } = require('../src/utils/crypto');
const totp = require('../src/utils/totp');

describe('field encryption', () => {
  it('round-trips and uses a fresh IV each time', () => {
    const a = encrypt('JBSWY3DPEHPK3PXP');
    expect(a).not.toBe(encrypt('JBSWY3DPEHPK3PXP'));
    expect(decrypt(a)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('detects tampering', () => {
    const parts = encrypt('secret').split(':');
    parts[3] = Buffer.from('tampered').toString('base64');
    expect(() => decrypt(parts.join(':'))).toThrow();
    expect(() => decrypt('garbage')).toThrow();
  });
});

describe('totp', () => {
  it('verifies current codes and blocks replays', () => {
    const { secret } = totp.newSecret('a@b.com');
    const code = totp.generateCode(secret);
    const step = totp.verifyCode(secret, code);
    expect(step).toEqual(expect.any(Number));
    expect(totp.verifyCode(secret, code, step)).toBeNull();
    expect(totp.verifyCode(secret, 'abcdef')).toBeNull();
  });

  it('recognises recovery code formats', () => {
    const { codes, hashes } = totp.newRecoveryCodes();
    expect(codes[0]).toMatch(/^[a-f0-9]{5}-[a-f0-9]{5}$/);
    expect(totp.looksLikeRecoveryCode(codes[0].toUpperCase())).toBe(true);
    expect(totp.hashRecoveryCode(` ${codes[0].replace('-', '')} `)).toBe(hashes[0]);
    expect(totp.looksLikeRecoveryCode('123456')).toBe(false);
  });
});
