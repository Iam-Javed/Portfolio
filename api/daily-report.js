import { collect } from './_stats.js';

// Runs every day at 8 PM IST (14:30 UTC, see vercel.json "crons").
// Emails me who visited in the last 24 hours, what they clicked, and every Hire me message.
// Vercel signs cron calls with CRON_SECRET, so nobody else can trigger it.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ist = (iso) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
const where = (v) => [v.city, v.country].filter(Boolean).join(', ') || 'unknown';

function html(r) {
  const rows = (pairs) => pairs.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0">${esc(k)}</td><td style="text-align:right"><b>${v}</b></td></tr>`).join('');
  const box = 'border:1px solid #d0d7de;border-radius:8px;padding:12px 14px;margin:12px 0';

  const msgs = r.messages.length
    ? r.messages.map((m) => `<div style="${box}"><b>${esc(m.name)}</b> &lt;<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>&gt;<br><small>${esc(ist(m.at))} · ${esc(where(m))}</small><p style="white-space:pre-wrap;margin:8px 0 0">${esc(m.message)}</p></div>`).join('')
    : '<p style="color:#57606a">No Hire me messages today.</p>';

  const visits = r.visits.length
    ? r.visits.map((v) => `<div style="${box}"><b>${esc(ist(v.first))}</b> · ${esc(where(v))} · ${esc(v.device)}${v.ref ? ` · came from ${esc(v.ref)}` : ''}<ul style="margin:6px 0 0;padding-left:18px">${v.actions.map((a) => `<li><small>${esc(ist(a.at).split(', ').pop())}</small> ${esc(a.what)}</li>`).join('')}</ul></div>`).join('')
    : '<p style="color:#57606a">No visitors in the last 24 hours.</p>';

  return `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:640px;color:#1f2328">
  <h2 style="margin:0 0 4px">Portfolio report · ${esc(ist(new Date().toISOString()).split(',')[0])}</h2>
  <p style="margin:0;color:#57606a">Last 24 hours on javed-devops.vercel.app</p>
  <table style="margin:14px 0;font-size:15px">${rows([['Visits', r.totals.visits], ['Page views', r.totals.pageViews], ['Opened Hire me chat', r.totals.hireOpens], ['Messages received', r.totals.messages]])}</table>
  <h3>💬 Hire me messages</h3>${msgs}
  <h3>🌍 Where visitors came from</h3><table>${rows(r.cities.length ? r.cities : [['—', 0]])}</table>
  <h3>🖱️ What they clicked most</h3><table>${rows(r.byEvent.length ? r.byEvent : [['—', 0]])}</table>
  <h3>📜 Visitor log (each visit, step by step)</h3>${visits}
  <p style="color:#57606a;font-size:12px">Full details anytime at javed-devops.vercel.app/stats</p></div>`;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).end();
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: false, reason: 'blob not connected' });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return res.status(200).json({ ok: false, reason: 'RESEND_API_KEY / CONTACT_TO_EMAIL not set' });

  const r = await collect({ days: 2, sinceMs: Date.now() - 24 * 3600 * 1000 });
  const subject = `Portfolio: ${r.totals.visits} visits, ${r.totals.messages} message${r.totals.messages === 1 ? '' : 's'} today`;

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Portfolio <onboarding@resend.dev>',
      to: [to],
      subject,
      html: html(r),
    }),
  });
  if (!resp.ok) {
    console.error('daily report email failed', resp.status, await resp.text());
    return res.status(502).json({ ok: false });
  }
  return res.status(200).json({ ok: true, visits: r.totals.visits, messages: r.totals.messages });
}
