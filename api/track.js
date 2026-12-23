import { put } from '@vercel/blob';
import { clean, b64url, day, rand, geo, readBody, blobReady, cors } from './_lib.js';

// Stores one click/visit. Everything needed for the stats page is packed into the
// file *name*, so /api/stats can count events by listing files without opening them.
const ALLOWED = new Set([
  'page_view', 'tab_open', 'hire_open', 'hire_message_sent', 'hire_message_failed',
  'project_open', 'repo_click', 'pod_kill', 'pipeline_run', 'terminal_command',
  'resume_click', 'link_click', 'skill_open', 'experience_open', 'repo_filter', 'repo_search', 'planet_open', 'planet_table', 'bot_open', 'bot_ask',
]);

export default async function handler(req, res) {
  if (cors(req, res, 'POST, OPTIONS')) return;
  if (req.method !== 'POST') return res.status(405).end();
  const body = readBody(req);
  const event = clean(body.event, 32);
  if (!ALLOWED.has(event)) return res.status(204).end();
  if (!blobReady()) return res.status(204).end();

  const g = geo(req);
  const data = {};
  for (const [k, v] of Object.entries(body.data || {}).slice(0, 5)) data[clean(k, 20)] = clean(v, 40);
  const ref = clean(body.ref, 200);
  try { if (ref) { const host = new URL(ref).hostname; if (host && !host.endsWith('vercel.app')) data.ref = host; } } catch { /* ignore */ }

  const name = [Date.now(), event, g.country, g.device, b64url(g.city), b64url(JSON.stringify(data)).slice(0, 300), rand()].join('~');
  try {
    await put(`events/${day()}/${name}.txt`, '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
  } catch (e) {
    console.error('track failed', e?.message);
  }
  return res.status(204).end();
}
