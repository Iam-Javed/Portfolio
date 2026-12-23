import { useEffect, useState } from 'react';
import { API } from '../config.js';

// Private page: javed-devops.vercel.app/stats
// Ask for the STATS_TOKEN once, keep it for this browser session only.
export default function Stats() {
  const [token, setToken] = useState(() => sessionStorage.getItem('stats_token') || '');
  const [input, setInput] = useState('');
  const [days, setDays] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setErr('');
    fetch(`${API}/api/stats?days=${days}`, { headers: { 'x-stats-token': token } })
      .then(async (r) => {
        if (r.status === 401) {
          sessionStorage.removeItem('stats_token');
          setToken('');
          throw new Error('Wrong token');
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [token, days]);

  if (!token) {
    return (
      <div className="stats-login">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem('stats_token', input.trim());
            setToken(input.trim());
          }}
        >
          <p className="mono dim small">$ kubectl auth can-i get stats</p>
          <h2>Private stats</h2>
          <input type="password" placeholder="Stats token" value={input} onChange={(e) => setInput(e.target.value)} autoFocus />
          <button className="btn btn-green" type="submit">Open</button>
          {err && <p className="chat-error">{err}</p>}
        </form>
      </div>
    );
  }

  const maxDay = Math.max(1, ...(data?.byDay || []).map((d) => d[1]));

  return (
    <div className="app stats">
      <header className="topbar">
        <a className="brand" href="/"><span className="prompt">javed@prod</span><span className="dim">:~/stats$</span></a>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Time range">
          <option value={1}>last 24 hours</option>
          <option value={7}>last 7 days</option>
          <option value={30}>last 30 days</option>
          <option value={90}>last 90 days</option>
        </select>
        <button className="btn" onClick={() => { sessionStorage.removeItem('stats_token'); setToken(''); }}>Lock</button>
      </header>

      <main className="main stack">
        {loading && <p className="dim">loading…</p>}
        {err && <p className="chat-error">{err}</p>}
        {data?.setup && <p className="panel">⚠️ {data.setup}</p>}

        {data?.totals && (
          <>
            <div className="grid-4">
              <Stat label="visits" value={data.totals.visits} />
              <Stat label="page views" value={data.totals.pageViews} />
              <Stat label="hire chat opened" value={data.totals.hireOpens} />
              <Stat label="messages received" value={data.totals.messages} />
            </div>

            <section className="panel">
              <h3 className="mono">visits per day</h3>
              <div className="bars">
                {data.byDay.length === 0 && <span className="dim">no visits yet</span>}
                {data.byDay.map(([d, n]) => (
                  <div className="bar" key={d} title={`${d}: ${n}`}>
                    <span style={{ height: `${(n / maxDay) * 100}%` }} />
                    <small>{d.slice(5)}</small>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid-2">
              <List title="what people clicked" rows={data.byEvent} />
              <List title="tabs opened" rows={data.tabs} />
              <List title="projects" rows={data.projects} />
              <List title="links (github, resume…)" rows={data.links} />
              <List title="countries" rows={data.countries} />
              <List title="cities" rows={data.cities} />
              <List title="devices" rows={data.devices} />
              <List title="came from" rows={data.referrers} />
              <List title="terminal commands" rows={data.commands} />
            </div>

            <section className="panel">
              <h3 className="mono">messages from the Hire me chat</h3>
              {data.messages.length === 0 && <p className="dim">none yet</p>}
              {data.messages.map((m, i) => (
                <div className="msg" key={i}>
                  <p><b>{m.name}</b> · <a href={`mailto:${m.email}`}>{m.email}</a> <span className="dim small">· {new Date(m.at).toLocaleString()} · {m.city ? m.city + ', ' : ''}{m.country}</span></p>
                  <p className="pre">{m.message}</p>
                </div>
              ))}
            </section>

            <section className="panel">
              <h3 className="mono">visitor log (each visit, step by step)</h3>
              {data.visits.length === 0 && <p className="dim">no visits yet</p>}
              {data.visits.map((v, i) => (
                <details className="visit" key={i} open={i < 3}>
                  <summary>
                    <b>{new Date(v.first).toLocaleString()}</b> · {v.city ? v.city + ', ' : ''}{v.country} · {v.device}
                    {v.ref ? ` · from ${v.ref}` : ''} <span className="dim small">({v.actions.length} actions)</span>
                  </summary>
                  <ul className="bullets">
                    {v.actions.map((a, j) => (
                      <li key={j}><span className="mono dim small">{new Date(a.at).toLocaleTimeString()}</span> {a.what}</li>
                    ))}
                  </ul>
                </details>
              ))}
            </section>

            <section className="panel">
              <h3 className="mono">live feed (latest clicks)</h3>
              <div className="table-wrap">
                <table className="ktable">
                  <thead><tr><th>TIME</th><th>EVENT</th><th>DETAIL</th><th>WHERE</th><th>DEVICE</th></tr></thead>
                  <tbody>
                    {data.recent.map((r, i) => (
                      <tr key={i}>
                        <td className="mono small">{new Date(r.at).toLocaleString()}</td>
                        <td className="mono">{r.event}</td>
                        <td className="mono small">{Object.entries(r.data).filter(([k]) => k !== 's').map(([k, v]) => `${k}=${v}`).join(' ')}</td>
                        <td className="small">{r.city ? r.city + ', ' : ''}{r.country}</td>
                        <td className="small">{r.device}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="panel metric">
      <span className="mono dim small">{label}</span>
      <span className="metric-val">{value}</span>
    </div>
  );
}

function List({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="panel">
      <h3 className="mono">{title}</h3>
      {rows.length === 0 && <p className="dim small">nothing yet</p>}
      <ul className="hlist">
        {rows.map(([k, v]) => (
          <li key={k}>
            <span className="hl-label">{k}</span>
            <span className="hl-bar"><span style={{ width: `${(v / max) * 100}%` }} /></span>
            <span className="mono">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
