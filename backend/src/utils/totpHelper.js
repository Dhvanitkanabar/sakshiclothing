import crypto from 'crypto';

// Base32 character set (RFC 4648)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateBase32Secret(length = 20) {
  const randomBytes = crypto.randomBytes(length);
  let base32 = '';
  for (let i = 0; i < randomBytes.length; i++) {
    base32 += BASE32_ALPHABET[randomBytes[i] % 32];
  }
  return base32;
}

function base32ToBuffer(base32) {
  const cleanBase32 = base32.toUpperCase().replace(/=+$/, '');
  let bits = '';
  for (let i = 0; i < cleanBase32.length; i++) {
    const val = BASE32_ALPHABET.indexOf(cleanBase32[i]);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  return Buffer.from(bytes);
}

export function generateTotpCode(secret, timeStep = null) {
  const key = base32ToBuffer(secret);
  const step = timeStep !== null ? timeStep : Math.floor(Date.now() / 1000 / 30);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigInt64BE(BigInt(step));

  const hmac = crypto.createHmac('sha1', key);
  hmac.update(counterBuffer);
  const digest = hmac.digest();

  const offset = digest[digest.length - 1] & 0xf;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

export function verifyTotpCode(secret, token, window = 1) {
  if (!token || typeof token !== 'string') return false;
  const cleanToken = token.trim();
  if (cleanToken.length !== 6) return false;
  const currentStep = Math.floor(Date.now() / 1000 / 30);

  for (let errorWindow = -window; errorWindow <= window; errorWindow++) {
    const step = currentStep + errorWindow;
    const generated = generateTotpCode(secret, step);
    const bufA = Buffer.from(cleanToken);
    const bufB = Buffer.from(generated);
    if (bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)) {
      return true;
    }
  }
  return false;
}

export function generateBackupCodes(count = 8) {
  const plainCodes = [];
  const hashedCodes = [];

  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString('hex'); // 8-char hex code e.g. "a3f89e21"
    plainCodes.push(code);
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    hashedCodes.push({ codeHash: hash, used: false });
  }

  return { plainCodes, hashedCodes };
}

export function verifyAndConsumeBackupCode(savedCodes, candidateCode) {
  if (!Array.isArray(savedCodes) || !candidateCode) return false;
  const candidateHash = crypto.createHash('sha256').update(candidateCode.trim()).digest('hex');

  for (const item of savedCodes) {
    if (!item.used && item.codeHash === candidateHash) {
      item.used = true;
      return true;
    }
  }
  return false;
}
