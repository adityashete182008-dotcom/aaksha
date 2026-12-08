import test from 'node:test';
import assert from 'node:assert/strict';
import {
  handleSendOtp,
  handleVerifyOtp,
  maskIdentifier,
  normalizeIdentifier,
  validateIdentifier,
  verifySessionToken,
} from '../server/otpAuthHandler.js';

test('normalizeIdentifier and validateIdentifier handle email and E.164 phone numbers', () => {
  assert.equal(normalizeIdentifier('email', '  Studio@Example.COM  '), 'studio@example.com');
  assert.equal(validateIdentifier('email', 'studio@example.com'), true);
  assert.equal(validateIdentifier('email', 'invalid-email'), false);

  assert.equal(normalizeIdentifier('phone', '+91 (987) 654-3210'), '+919876543210');
  assert.equal(validateIdentifier('phone', '+919876543210'), true);
  assert.equal(validateIdentifier('phone', '+123'), false);
});

test('maskIdentifier redacts email and phone safely', () => {
  assert.equal(maskIdentifier('email', 'aarav@studio.com'), 'aa***@studio.com');
  assert.equal(maskIdentifier('phone', '+919876543210'), '+91••••3210');
});

test('OTP lifecycle enforces validation, cooldown, wrong attempts, verification, and replay protection', async () => {
  const uniqueEmail = `unit-${Date.now()}@aaksha.ai`;

  // Invalid email
  const bad = await handleSendOtp({ channel: 'email', identifier: 'nope' });
  assert.equal(bad.statusCode, 400);
  assert.equal(bad.payload.ok, false);

  // Send OTP
  const sent = await handleSendOtp({ channel: 'email', identifier: uniqueEmail, name: 'Aarav' });
  assert.equal(sent.statusCode, 200);
  assert.equal(sent.payload.ok, true);
  assert.match(sent.payload.devPreviewCode, /^\d{6}$/);

  // Immediate resend triggers 30s cooldown (429)
  const cooldown = await handleSendOtp({ channel: 'email', identifier: uniqueEmail });
  assert.equal(cooldown.statusCode, 429);
  assert.ok(cooldown.payload.retryAfterSeconds > 0);

  // Wrong code decrements remaining attempts
  const wrong = await handleVerifyOtp({
    channel: 'email',
    identifier: uniqueEmail,
    challengeId: sent.payload.challengeId,
    code: '000000',
  });
  assert.equal(wrong.statusCode, 401);
  assert.equal(wrong.payload.remainingAttempts, 4);

  // Correct code verifies and returns signed session token
  const verified = await handleVerifyOtp({
    channel: 'email',
    identifier: uniqueEmail,
    challengeId: sent.payload.challengeId,
    code: sent.payload.devPreviewCode,
    name: 'Aarav',
  });
  assert.equal(verified.statusCode, 200);
  assert.equal(verified.payload.ok, true);
  assert.equal(verified.payload.user.verified, true);
  assert.equal(verified.payload.user.authProvider, 'otp-email');

  const claims = verifySessionToken(verified.payload.user.sessionToken);
  assert.ok(claims);
  assert.equal(claims.name, 'Aarav');
  assert.equal(verifySessionToken(`${verified.payload.user.sessionToken}tampered`), null);

  // Replay attempt is rejected
  const replay = await handleVerifyOtp({
    channel: 'email',
    identifier: uniqueEmail,
    challengeId: sent.payload.challengeId,
    code: sent.payload.devPreviewCode,
  });
  assert.equal(replay.statusCode, 400);
});

test('OTP locks out challenge after 5 consecutive incorrect attempts', async () => {
  const uniquePhone = `+9199${String(Date.now()).slice(-8)}`;
  const sent = await handleSendOtp({ channel: 'phone', identifier: uniquePhone });
  assert.equal(sent.statusCode, 200);

  const wrongCode = sent.payload.devPreviewCode === '111111' ? '222222' : '111111';
  for (let i = 1; i <= 4; i++) {
    const attempt = await handleVerifyOtp({
      channel: 'phone',
      identifier: uniquePhone,
      challengeId: sent.payload.challengeId,
      code: wrongCode,
    });
    assert.equal(attempt.statusCode, 401);
    assert.equal(attempt.payload.remainingAttempts, 5 - i);
  }

  const locked = await handleVerifyOtp({
    channel: 'phone',
    identifier: uniquePhone,
    challengeId: sent.payload.challengeId,
    code: wrongCode,
  });
  assert.equal(locked.statusCode, 429);
  assert.equal(locked.payload.locked, true);
});
