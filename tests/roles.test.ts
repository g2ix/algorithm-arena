import { describe, expect, it } from 'vitest';
import { adminEmails, autoRole, checkClaims, safeNext } from '../lib/roles';

describe('automatic roles from the email', () => {
  const admins = adminEmails(undefined);
  it('the owner is admin', () => expect(autoRole('gran.sabandal@usc.edu.ph', admins)).toBe('admin'));
  it('is case-insensitive', () => expect(autoRole('  Gran.Sabandal@USC.edu.ph ', admins)).toBe('admin'));
  it('names at usc.edu.ph are faculty', () => {
    expect(autoRole('juan.delacruz@usc.edu.ph', admins)).toBe('faculty');
    expect(autoRole('mreyes2@usc.edu.ph', admins)).toBe('faculty');
  });
  it('numbers at usc.edu.ph are students', () => expect(autoRole('14400055@usc.edu.ph', admins)).toBe('student'));
  it('other domains wait for approval', () => {
    expect(autoRole('someone@gmail.com', admins)).toBeNull();
    expect(autoRole('14400055@gmail.com', admins)).toBeNull();
    expect(autoRole('juan@usc.edu.ph.evil.com', admins)).toBeNull();
    expect(autoRole('juan@sub.usc.edu.ph', admins)).toBeNull();
  });
  it('ADMIN_EMAILS replaces the default list', () => {
    const list = adminEmails('a@x.com, B@Y.com');
    expect(list).toEqual(['a@x.com', 'b@y.com']);
    expect(autoRole('gran.sabandal@usc.edu.ph', list)).toBe('faculty');
  });
});

describe('sign-in redirect target', () => {
  it('keeps same-site paths', () => expect(safeNext('/join?code=ABC123')).toBe('/join?code=ABC123'));
  it('refuses other sites', () => {
    for (const bad of ['https://evil.com', '//evil.com', '/' + String.fromCharCode(92) + 'evil.com', 'evil', '', null, '/x\r\nSet-Cookie: a=b']) expect(safeNext(bad)).toBe('/admin');
  });
});

describe('Google ID token checks', () => {
  const ok = { iss: 'https://accounts.google.com', aud: 'cid', exp: 2000, nonce: 'n', sub: '1', email: 'a@usc.edu.ph', email_verified: true };
  it('accepts a good token', () => expect(checkClaims(ok, 'cid', 'n', 1000)).toBeNull());
  it('rejects wrong audience, issuer, nonce, expiry, unverified email', () => {
    expect(checkClaims({ ...ok, aud: 'other' }, 'cid', 'n', 1000)).toMatch(/audience/);
    expect(checkClaims({ ...ok, iss: 'https://evil.com' }, 'cid', 'n', 1000)).toMatch(/issuer/);
    expect(checkClaims(ok, 'cid', 'x', 1000)).toMatch(/nonce/);
    expect(checkClaims(ok, 'cid', 'n', 5000)).toMatch(/expired/);
    expect(checkClaims({ ...ok, email_verified: false }, 'cid', 'n', 1000)).toMatch(/verified/);
  });
});
