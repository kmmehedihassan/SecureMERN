import { describe, expect, it } from 'vitest';
import { describeDevice, passwordScore } from './format';

describe('passwordScore', () => {
  it('rates weak and strong passwords', () => {
    expect(passwordScore('')).toBe(0);
    expect(passwordScore('aaaaaaaaaaaaaaaa')).toBeLessThanOrEqual(1);
    expect(passwordScore('Correct-Horse-Battery-9')).toBe(4);
  });
});

describe('describeDevice', () => {
  it('summarises common user agents', () => {
    expect(describeDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15')).toBe('Safari on macOS');
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36 Edg/130.0')).toBe('Edge on Windows');
    expect(describeDevice('')).toBe('Browser on unknown OS');
  });
});
