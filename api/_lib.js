import crypto from 'node:crypto';

export const clean = (v, max) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);

export const b64url = (s) => Buffer.from(s, 'utf8').toString('base64url');
export const unb64url = (s) => {
  try { return Buffer.from(s || '', 'base64url').toString('utf8'); } catch { return ''; }
};

export const day = (d = new Date()) => d.toISOString().slice(0, 10);

export const rand = () => crypto.randomBytes(6).toString('hex');

export function geo(req) {
  const h = req.headers;
  let city = '';
  try { city = decodeURIComponent(h['x-vercel-ip-city'] || ''); } catch { /* ignore */ }
  return {
    country: clean(h['x-vercel-ip-country'] || 'XX', 2).toUpperCase(),
    city: clean(city, 40),
    device: /mobile|android|iphone|ipad/i.test(h['user-agent'] || '') ? 'mobile' : 'desktop',
  };
}

// one-way hash of the IP, only used for rate limiting. raw IPs are never stored.
export function ipHash(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  return crypto.createHash('sha256').update(ip + (process.env.STATS_TOKEN || 'salt')).digest('hex').slice(0, 16);
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

export const blobReady = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

// CORS: the GitHub Pages copy of the site (iam-javed.github.io) calls this API cross-origin.
// Only listed origins get the header; everything else stays same-origin only.
const ORIGINS = new Set(['https://iam-javed.github.io', ...String(process.env.EXTRA_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)]);

// returns true when the request was a preflight and has been answered
export function cors(req, res, methods = 'GET, POST, OPTIONS') {
  const origin = req.headers.origin;
  if (origin && ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-stats-token');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}
