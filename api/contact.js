import { put, list } from '@vercel/blob';
import { clean, readBody, rand, geo, ipHash, blobReady, cors } from './_lib.js';

// "Hire me" chat → email to me.
// Setup (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY     from resend.com (free tier is plenty)
//   CONTACT_TO_EMAIL   the inbox that should receive messages
// Every message is also saved to Vercel Blob, so nothing is lost even if email fails.

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const MAX_PER_HOUR = 3;

export default async function handler(req, res) {
  if (cors(req, res, 'POST, OPTIONS')) return;
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const b = readBody(req);
  if (b.website) return res.status(200).json({ ok: true }); // honeypot filled → bot, pretend it worked

  const name = clean(b.name, 80);
  const email = clean(b.email, 120);
  const message = String(b.message ?? '').replace(/\u0000/g, '').trim().slice(0, 2000);

  if (!name || !emailOk(email) || message.length < 10) {
    return res.status(400).json({ ok: false, error: 'invalid input' });
  }

  const who = ipHash(req);
  const g = geo(req);
  let saved = false;

  if (blobReady()) {
    try {
      const recent = await list({ prefix: `ratelimit/${who}/`, limit: 50 });
      const hourAgo = Date.now() - 3600_000;
      const count = recent.blobs.filter((x) => new Date(x.uploadedAt).getTime() > hourAgo).length;
      if (count >= MAX_PER_HOUR) return res.status(429).json({ ok: false, error: 'too many messages, try later' });
      await put(`ratelimit/${who}/${Date.now()}.txt`, '1', { access: 'public', addRandomSuffix: true });
      await put(
        `messages/${Date.now()}-${rand()}.json`,
        JSON.stringify({ name, email, message, at: new Date().toISOString(), country: g.country, city: g.city }),
        { access: 'public', addRandomSuffix: true, contentType: 'application/json' }
      );
      saved = true;
    } catch (e) {
      console.error('blob save failed', e?.message);
    }
  }

  let emailed = false;
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (key && to) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.CONTACT_FROM_EMAIL || 'Portfolio <onboarding@resend.dev>',
          to: [to],
          reply_to: email,
          subject: `Portfolio: new message from ${name.replace(/[\r\n]/g, ' ')}`,
          text: `Name: ${name}\nEmail: ${email}\nFrom: ${g.city ? g.city + ', ' : ''}${g.country}\n\n${message}\n\n— sent from the Hire me chat on your portfolio`,
        }),
      });
      emailed = r.ok;
      if (!r.ok) console.error('resend error', r.status, await r.text());
    } catch (e) {
      console.error('email failed', e?.message);
    }
  }

  if (!emailed && !saved) return res.status(503).json({ ok: false, error: 'contact not configured' });
  return res.status(200).json({ ok: true });
}
