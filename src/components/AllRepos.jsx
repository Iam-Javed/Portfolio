import { useMemo, useState } from 'react';
import { repos } from '../data.js';
import { track } from '../track.js';

const CATS = ['All', 'DevOps', 'Kubernetes', 'Cloud', 'AI & Python', 'Web', 'IoT & Mobile', 'Learning'];

// Every public repo, filterable. Like `gh repo list`, but with buttons.
export default function AllRepos() {
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return repos.filter((r) =>
      (cat === 'All' || r.cat === cat) &&
      (!term || (r.name + ' ' + r.desc + ' ' + r.lang).toLowerCase().includes(term))
    );
  }, [cat, q]);

  const count = (c) => (c === 'All' ? repos.length : repos.filter((r) => r.cat === c).length);

  return (
    <section className="stack">
      <div className="repos-head">
        <div>
          <h2 className="h2" style={{ marginBottom: 2 }}>All repositories <span className="dim small">({repos.length})</span></h2>
          <p className="mono dim small">$ gh repo list Iam-Javed --limit 100</p>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search repos… (e.g. kubernetes)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onBlur={() => q && track('repo_search', { q: q.slice(0, 30) })}
          aria-label="Search repositories"
        />
      </div>

      <div className="chips">
        {CATS.map((c) => (
          <button
            key={c}
            className={'chip chip-btn' + (cat === c ? ' chip-on' : '')}
            onClick={() => { setCat(c); track('repo_filter', { cat: c }); }}
          >
            {c} <span className="dim">{count(c)}</span>
          </button>
        ))}
      </div>

      <div className="repo-grid">
        {list.map((r) => (
          <a
            key={r.name}
            className="panel repo"
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('repo_click', { project: r.name.slice(0, 40) })}
          >
            <span className="repo-name mono">{r.name}</span>
            <span className="small">{r.desc}</span>
            <span className="repo-meta small dim">
              <span className={'lang-dot l-' + r.lang.toLowerCase().replace(/[^a-z]/g, '')} />
              {r.lang} · {r.cat} · updated {r.updated}
            </span>
          </a>
        ))}
        {list.length === 0 && <p className="dim">No repos match that. Try another word.</p>}
      </div>
    </section>
  );
}
