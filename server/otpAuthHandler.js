import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Ephemeral fallback secret per process if OTP_SECRET isn't set in .env
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getOtpSecret() {
  const configured = (process.env.OTP_SECRET || '').trim();
  return configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

/**
 * In-memory OTP challenge store keyed by normalized `<channel>:<identifier>`.
 * Stores only HMAC-SHA256 hashes of the 6-digit code — never plaintext codes.
 */
const challengeStore = new Map();

function sweepExpiredChallenges() {
  const now = Date.now();
  for (const [key, record] of challengeStore.entries()) {
    if (now - record.createdAt > OTP_TTL_MS + 60_000) {
      challengeStore.delete(key);
    }
  }
}

export function normalizeIdentifier(channel, rawIdentifier) {
  const raw = typeof rawIdentifier === 'string' ? rawIdentifier.trim() : '';
  if (channel === 'phone') {
    const cleaned = raw.replace(/[\s\-().]/g, '');
    const normalized = cleaned.startsWith('+')
      ? `+${cleaned.slice(1).replace(/\D/g, '')}`
      : `+${cleaned.replace(/\D/g, '')}`;
    return normalized;
  }
  return raw.toLowerCase();
}

export function validateIdentifier(channel, identifier) {
  if (channel === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier);
  }
  if (channel === 'phone') {
    // Expects + followed by 8 to 15 digits (E.164 style)
    return /^\+\d{8,15}$/.test(identifier);
  }
  return false;
}

export function maskIdentifier(channel, identifier) {
  if (channel === 'email') {
    const [local, domain] = identifier.split('@');
    if (!local || !domain) return identifier;
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
  }
  if (identifier.length <= 4) return identifier;
  return `${identifier.slice(0, 3)}••••${identifier.slice(-4)}`;
}

function hashOtpCode(challengeId, identifier, code) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${challengeId}:${identifier}:${code}`)
    .digest('hex');
}

function signSessionToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function deliverEmailOtp({ to, code, displayName }) {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (!resendKey) return { delivered: false, provider: 'dev-inbox' };

  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'AAKSHA Studio <onboarding@resend.dev>').trim();
  const safeName = displayName || 'Photographer';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [to],
      subject: `${code} is your AAKSHA Studio sign-in code`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;background:#09090F;color:#fff;padding:32px;border-radius:16px;">
          <h2 style="margin:0 0 12px;color:#FF72A8;">AAKSHA Studio Verification</h2>
          <p style="margin:0 0 20px;color:#d4d4d8;">Hi ${safeName}, enter this 6-digit code to sign in to your AAKSHA Studio account. It expires in 5 minutes.</p>
          <div style="display:inline-block;padding:14px 24px;font-size:28px;font-weight:700;letter-spacing:8px;background:#15131C;border:1px solid #FF72A8;border-radius:12px;color:#fff;">
            ${code}
          </div>
          <p style="margin:20px 0 0;font-size:12px;color:#a1a1aa;">If you did not request this code, you can safely ignore this message.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Email provider error (${res.status}): ${text || 'failed'}`);
  }

  return { delivered: true, provider: 'resend' };
}

async function deliverSmsOtp({ to, code }) {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const from = (process.env.TWILIO_FROM_NUMBER || '').trim();
  if (!sid || !token || !from) return { delivered: false, provider: 'dev-inbox' };

  const params = new URLSearchParams({
    To: to,
    From: from,
    Body: `Your AAKSHA Studio verification code is ${code}. Valid for 5 minutes.`,
  });

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SMS provider error (${res.status}): ${text || 'failed'}`);
  }

  return { delivered: true, provider: 'twilio' };
}

function deriveUserName(channel, identifier, providedName) {
  const trimmed = typeof providedName === 'string' ? providedName.trim() : '';
  if (trimmed.length >= 2) return trimmed;
  if (channel === 'email') {
    const local = identifier.split('@')[0] || 'Photographer';
    const formatted = local
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
    return formatted || 'AAKSHA Photographer';
  }
  return `Studio ${identifier.slice(-4)}`;
}

function makeInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'AA';
}

export async function handleSendOtp(body) {
  sweepExpiredChallenges();

  const channel = body?.channel === 'phone' ? 'phone' : 'email';
  const identifier = normalizeIdentifier(channel, body?.identifier);
  const displayName = typeof body?.name === 'string' ? body.name.trim() : '';

  if (!validateIdentifier(channel, identifier)) {
    return {
      statusCode: 400,
      payload: {
        ok: false,
        error:
          channel === 'email'
            ? 'Please enter a valid email address.'
            : 'Please enter a valid phone number with country code (e.g. +91 9876543210).',
      },
    };
  }

  const key = `${channel}:${identifier}`;
  const existing = challengeStore.get(key);
  const now = Date.now();

  if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil(
      (RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000
    );
    return {
      statusCode: 429,
      payload: {
        ok: false,
        retryAfterSeconds,
        error: `Please wait ${retryAfterSeconds}s before requesting another code.`,
      },
    };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const challengeId = crypto.randomUUID();
  const codeHash = hashOtpCode(challengeId, identifier, code);

  let delivery = { delivered: false, provider: 'dev-inbox' };
  try {
    delivery =
      channel === 'email'
        ? await deliverEmailOtp({ to: identifier, code, displayName })
        : await deliverSmsOtp({ to: identifier, code });
  } catch (err) {
    return {
      statusCode: 502,
      payload: {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to deliver verification code.',
      },
    };
  }

  challengeStore.set(key, {
    challengeId,
    channel,
    identifier,
    displayName,
    codeHash,
    attempts: 0,
    createdAt: now,
    lastSentAt: now,
    expiresAt: now + OTP_TTL_MS,
  });

  if (!delivery.delivered) {
    console.info(
      `[AAKSHA OTP][dev-inbox] ${channel.toUpperCase()} -> ${identifier} | Code: ${code} (expires in 5m)`
    );
  }

  return {
    statusCode: 200,
    payload: {
      ok: true,
      challengeId,
      channel,
      maskedTarget: maskIdentifier(channel, identifier),
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      deliveryMode: delivery.delivered ? delivery.provider : 'dev-inbox',
      // Only include preview code when running locally without an external email/SMS provider
      ...(delivery.delivered ? {} : { devPreviewCode: code }),
    },
  };
}

export async function handleVerifyOtp(body) {
  sweepExpiredChallenges();

  const channel = body?.channel === 'phone' ? 'phone' : 'email';
  const identifier = normalizeIdentifier(channel, body?.identifier);
  const code = typeof body?.code === 'string' ? body.code.replace(/\D/g, '') : '';
  const challengeId = typeof body?.challengeId === 'string' ? body.challengeId.trim() : '';

  if (!validateIdentifier(channel, identifier)) {
    return {
      statusCode: 400,
      payload: { ok: false, error: 'Invalid email or phone identifier.' },
    };
  }

  if (code.length !== 6) {
    return {
      statusCode: 400,
      payload: { ok: false, error: 'Enter the full 6-digit verification code.' },
    };
  }

  const key = `${channel}:${identifier}`;
  const record = challengeStore.get(key);

  if (!record || (challengeId && record.challengeId !== challengeId)) {
    return {
      statusCode: 400,
      payload: {
        ok: false,
        error: 'No active verification code found. Please request a new OTP.',
      },
    };
  }

  if (Date.now() > record.expiresAt) {
    challengeStore.delete(key);
    return {
      statusCode: 410,
      payload: {
        ok: false,
        expired: true,
        error: 'This verification code has expired. Please request a new one.',
      },
    };
  }

  const expectedBuf = Buffer.from(record.codeHash, 'hex');
  const providedBuf = Buffer.from(hashOtpCode(record.challengeId, identifier, code), 'hex');

  const isMatch =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isMatch) {
    record.attempts += 1;
    const remaining = MAX_ATTEMPTS - record.attempts;

    if (remaining <= 0) {
      challengeStore.delete(key);
      return {
        statusCode: 429,
        payload: {
          ok: false,
          locked: true,
          remainingAttempts: 0,
          error: 'Too many incorrect attempts. Please request a new verification code.',
        },
      };
    }

    return {
      statusCode: 401,
      payload: {
        ok: false,
        remainingAttempts: remaining,
        error: `Incorrect OTP code. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining.`,
      },
    };
  }

  // Verified — consume challenge (one-time use)
  challengeStore.delete(key);

  const name = deriveUserName(channel, identifier, body?.name || record.displayName);
  const nowIso = new Date().toISOString();
  const userId = `otp-${crypto.createHash('sha256').update(key).digest('hex').slice(0, 12)}`;

  const user = {
    id: userId,
    name,
    email: channel === 'email' ? identifier : '',
    phone: channel === 'phone' ? identifier : undefined,
    initials: makeInitials(name),
    signedInAt: nowIso,
    verified: true,
    authProvider: channel === 'email' ? 'otp-email' : 'otp-phone',
  };

  const sessionToken = signSessionToken({
    sub: userId,
    channel,
    identifier,
    name,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  });

  return {
    statusCode: 200,
    payload: {
      ok: true,
      user: {
        ...user,
        sessionToken,
      },
    },
  };
}
