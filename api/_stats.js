import { list } from '@vercel/blob';
import { unb64url, day } from './_lib.js';

// Shared by /api/stats (the private page) and /api/daily-report (the 8 PM email).

async function listAll(prefix, max = 5000) {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < max);
  return out;
}

const inc = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
const top = (o, n = 10) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

function describe(e) {
  const d = e.data || {};
  switch (e.event) {
    case 'page_view': return `opened the site${d.tab ? ` (${d.tab})` : ''}${d.ref ? ` from ${d.ref}` : ''}`;
    case 'tab_open': return `opened ${d.tab}`;
    case 'project_open': return `viewed project ${d.project}`;
    case 'repo_click': return `opened GitHub repo ${d.project}`;
    case 'resume_click': return 'opened your resume';
    case 'link_click': return `clicked ${d.to}`;
    case 'hire_open': return 'opened the Hire me chat';
    case 'hire_message_sent': return 'SENT YOU A MESSAGE';
    case 'pipeline_run': return 'ran the pipeline demo';
    case 'pod_kill': return `killed pod ${d.project}`;
    case 'terminal_command': return `typed "${d.cmd}"`;
    case 'skill_open': return `looked at ${d.skill}`;
    case 'experience_open': return `expanded ${d.role}`;
    case 'repo_filter': return `filtered repos: ${d.cat}`;
    case 'repo_search': return `searched repos: "${d.q}"`;
    case 'bot_open': return 'opened the Ask Javed assistant';
    case 'bot_ask': return `asked the bot about ${d.topic}`;
    case 'planet_open': return `tapped planet ${d.planet || ''}`.trim();
    default: return e.event;
  }
}

// sinceMs: only events newer than this timestamp
export async function collect({ days = 30, sinceMs = 0 } = {}) {
  const prefixes = [];
  for (let i = 0; i < days; i++) prefixes.push(`events/${day(new Date(Date.now() - i * 86400000))}/`);
  const blobs = (await Promise.all(prefixes.map((p) => listAll(p)))).flat();

  const byEvent = {}, byDay = {}, countries = {}, cities = {}, devices = {}, tabs = {}, projects = {}, links = {}, commands = {}, referrers = {};
  const sessions = new Map();
  const recent = [];

  for (const b of blobs) {
    const file = b.pathname.split('/').pop().replace(/\.txt$/, '');
    const [ts, event, country, device, cityB64, dataB64] = file.split('~');
    if (Number(ts) < sinceMs) continue;
    let data = {};
    try { data = JSON.parse(unb64url(dataB64)); } catch { /* ignore */ }
    const city = unb64url(cityB64);
    const at = new Date(Number(ts)).toISOString();
    const e = { at, event, country, city, device, data };

    inc(byEvent, event);
    if (event === 'page_view') {
      inc(byDay, at.slice(0, 10));
      inc(countries, country);
      inc(devices, device);
      inc(cities, city ? `${city}, ${country}` : '');
      inc(referrers, data.ref || 'direct');
    }
    if (event === 'tab_open') inc(tabs, data.tab);
    if (event === 'project_open' || event === 'repo_click') inc(projects, `${data.project} (${event === 'repo_click' ? 'code' : 'viewed'})`);
    if (event === 'link_click' || event === 'resume_click') inc(links, event === 'resume_click' ? 'resume' : data.to);
    if (event === 'terminal_command') inc(commands, data.cmd);
    recent.push(e);

    const sid = data.s || `${country}-${city}-${device}-${at.slice(0, 13)}`;
    if (!sessions.has(sid)) sessions.set(sid, { first: at, last: at, country, city, device, ref: data.ref || '', actions: [] });
    const s = sessions.get(sid);
    if (at < s.first) s.first = at;
    if (at > s.last) s.last = at;
    if (data.ref && !s.ref) s.ref = data.ref;
    s.actions.push({ at, what: describe(e) });
  }
  recent.sort((a, b) => (a.at < b.at ? 1 : -1));

  const visits = [...sessions.values()]
    .map((v) => ({ ...v, actions: v.actions.sort((a, b) => (a.at < b.at ? -1 : 1)) }))
    .sort((a, b) => (a.first < b.first ? 1 : -1));

  const msgBlobs = (await listAll('messages/', 500)).sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1)).slice(0, 50);
  const messages = (await Promise.all(msgBlobs.map((m) => fetch(m.url).then((r) => r.json()).catch(() => null))))
    .filter(Boolean)
    .filter((m) => new Date(m.at).getTime() >= sinceMs);

  return {
    totals: { events: recent.length, pageViews: byEvent.page_view || 0, visits: visits.length, hireOpens: byEvent.hire_open || 0, messages: messages.length },
    byEvent: top(byEvent, 20),
    byDay: Object.entries(byDay).sort(),
    countries: top(countries),
    cities: top(cities),
    devices: top(devices),
    referrers: top(referrers),
    tabs: top(tabs),
    projects: top(projects),
    links: top(links),
    commands: top(commands),
    recent: recent.slice(0, 60),
    visits: visits.slice(0, 100),
    messages,
  };
}
