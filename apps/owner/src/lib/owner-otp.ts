import crypto from 'node:crypto';

export const OWNER_OTP_LENGTH = 4;
export const OWNER_OTP_TTL_MS = 10 * 60 * 1000;
export const OWNER_OTP_MAX_ATTEMPTS = 5;

function getOtpHmacSecret(): string {
  const secret =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    '';
  if (!secret) {
    throw new Error('Server secret key missing for OTP verification.');
  }
  return secret;
}

export function generateFourDigitOtp(): string {
  return String(crypto.randomInt(0, 10_000)).padStart(OWNER_OTP_LENGTH, '0');
}

export function hashOwnerOtp(
  userId: string,
  email: string,
  otp: string,
  purpose: 'register' | 'reset' = 'register'
): string {
  const prefix = purpose === 'reset' ? 'reset:' : '';
  const payload = `${prefix}${userId}:${email.trim().toLowerCase()}:${otp.trim()}`;
  return crypto.createHmac('sha256', getOtpHmacSecret()).update(payload).digest('hex');
}

export function verifyOwnerOtpHash(
  userId: string,
  email: string,
  otp: string,
  storedHex: string,
  purpose: 'register' | 'reset' = 'register'
): boolean {
  if (!storedHex || !/^[a-f0-9]{64}$/i.test(storedHex)) {
    return false;
  }
  const candidateHex = hashOwnerOtp(userId, email, otp, purpose);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(storedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'your email address';
  if (local.length <= 2) return `${local[0]}****@${domain}`;
  return `${local.slice(0, 2)}****@${domain}`;
}
