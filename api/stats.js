import crypto from 'node:crypto';
import { collect } from './_stats.js';
import { cors } from './_lib.js';

// Private numbers for /stats. Needs the STATS_TOKEN env var, sent as x-stats-token.

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export default async function handler(req, res) {
  if (cors(req, res, 'GET, OPTIONS')) return;
  const token = process.env.STATS_TOKEN;
  if (!token || !safeEqual(req.headers['x-stats-token'] || '', token)) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: true, setup: 'blob store not connected yet' });

  const days = Math.min(Number(req.query.days) || 30, 90);
  const sinceMs = Date.now() - days * 86400000;
  const data = await collect({ days: days + 1, sinceMs });
  return res.status(200).json({ ok: true, days, ...data });
}
