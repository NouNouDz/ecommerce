import crypto from 'crypto';
import zlib from 'zlib';
import { env } from '../config/env';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_TTL_MS = 5 * 60 * 1000;

// Track used single-use nonces until expiry to prevent replay attacks
const usedNonces = new Map<string, number>();

// Minimal crisp 5x7 pixel bitmap font for unambiguous CAPTCHA characters
const FONT_5X7: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderCaptchaPngDataUri(code: string): string {
  const width = 190;
  const height = 62;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);

  // Fill background (#F5F5F7)
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter byte
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      raw[idx] = 245;
      raw[idx + 1] = 245;
      raw[idx + 2] = 247;
      raw[idx + 3] = 255;
    }
  }

  const setPixel = (x: number, y: number, r: number, g: number, b: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * stride + 1 + x * 4;
    raw[idx] = r;
    raw[idx + 1] = g;
    raw[idx + 2] = b;
    raw[idx + 3] = 255;
  };

  // Light interference lines
  for (let l = 0; l < 5; l++) {
    const y0 = crypto.randomInt(6, height - 6);
    const y1 = crypto.randomInt(6, height - 6);
    for (let x = 0; x < width; x++) {
      const y = Math.round(y0 + ((y1 - y0) * x) / width);
      setPixel(x, y, 200, 205, 214);
    }
  }

  // Subtle background dots
  for (let d = 0; d < 120; d++) {
    setPixel(crypto.randomInt(0, width), crypto.randomInt(0, height), 190, 195, 204);
  }

  // Draw each character cleanly with slight random vertical offset & slight shear
  const scale = 4;
  const startX = 18;
  const stepX = 32;
  for (let i = 0; i < code.length; i++) {
    const glyph = FONT_5X7[code[i]];
    if (!glyph) continue;
    const offsetY = crypto.randomInt(12, 22);
    const shear = crypto.randomInt(-1, 2);
    const dark = i % 2 === 0 ? [29, 29, 31] : [0, 92, 190];

    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] !== '1') continue;
        const baseX = startX + i * stepX + gx * scale + Math.round((gy - 3) * shear * 0.4);
        const baseY = offsetY + gy * scale;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            setPixel(baseX + dx, baseY + dy, dark[0], dark[1], dark[2]);
          }
        }
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);

  return `data:image/png;base64,${png.toString('base64')}`;
}

function pruneExpiredNonces(now: number) {
  for (const [nonce, exp] of usedNonces.entries()) {
    if (exp < now) usedNonces.delete(nonce);
  }
}

function hashAnswer(nonce: string, answer: string): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`${nonce}:${answer.trim().toUpperCase()}`)
    .digest('hex');
}

export function generateCaptchaChallenge() {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  const nonce = crypto.randomBytes(12).toString('hex');
  const exp = Date.now() + CAPTCHA_TTL_MS;
  const expectedMac = hashAnswer(nonce, code);
  const payload = Buffer.from(JSON.stringify({ nonce, exp, expectedMac })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(payload)
    .digest('base64url');

  return {
    token: `${payload}.${sig}`,
    imageDataUri: renderCaptchaPngDataUri(code),
    expiresInSeconds: Math.floor(CAPTCHA_TTL_MS / 1000),
    // Exposed strictly in test mode? Never expose answer in response!
  };
}

export function verifyCaptchaToken(token: string, answer: string): boolean {
  if (!token || !answer) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;

  const expectedSig = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  let parsed: { nonce?: string; exp?: number; expectedMac?: string };
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return false;
  }

  const now = Date.now();
  pruneExpiredNonces(now);

  if (!parsed.nonce || !parsed.exp || !parsed.expectedMac || parsed.exp < now) {
    return false;
  }
  if (usedNonces.has(parsed.nonce)) {
    return false;
  }

  const actualMac = hashAnswer(parsed.nonce, answer);
  const aBuf = Buffer.from(actualMac, 'hex');
  const eBuf = Buffer.from(parsed.expectedMac, 'hex');
  if (aBuf.length !== eBuf.length || !crypto.timingSafeEqual(aBuf, eBuf)) {
    return false;
  }

  usedNonces.set(parsed.nonce, parsed.exp);
  return true;
}
