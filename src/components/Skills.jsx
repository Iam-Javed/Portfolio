import { lazy, Suspense, useMemo, useState } from 'react';
import { skills, projects, experience } from '../data.js';
import { track } from '../track.js';
import Logo from './Logo.jsx';

const Galaxy = lazy(() => import('./Galaxy.jsx'));

// Logo grid. Tap a tool to see what I did with it and where.
export default function Skills({ openHire }) {
  const all = useMemo(() => skills.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group }))), []);
  const [picked, setPicked] = useState(all[0].name);
  const [view, setView] = useState('grid');
  const switchView = (v) => { setView(v); track('tab_open', { tab: 'skills-' + v, from: 'toggle' }); };
  const s = all.find((x) => x.name === picked);

  const key = (v) => v.toLowerCase().replace(/[^a-z]/g, '');
  const usedIn = projects.filter((p) => p.stack.some((t) => key(t).includes(key(s.name)) || key(s.name).includes(key(t))));
  const usedAt = experience.filter((e) => s.logo && e.tools?.includes(s.logo));

  const pick = (name) => {
    setPicked(name);
    track('skill_open', { skill: name });
    if (window.innerWidth < 900) {
      setTimeout(() => { document.getElementById('skill-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 50);
    }
  };

  return (
    <div className="stack">
      <div className="sec-head">
        <p className="mono dim small">$ cat stack.yaml <span className="hint">← tap any tool</span></p>
        <div className="seg" role="tablist" aria-label="Skills view">
          <button role="tab" aria-selected={view === 'grid'} className={view === 'grid' ? 'on' : ''} onClick={() => switchView('grid')}>▦ Grid</button>
          <button role="tab" aria-selected={view === 'orbit'} className={view === 'orbit' ? 'on' : ''} onClick={() => switchView('orbit')}>◎ Release orbit</button>
        </div>
      </div>

      {view === 'orbit' && <Suspense fallback={<p className="dim small">loading…</p>}><Galaxy openHire={openHire} /></Suspense>}

      {view === 'grid' && <div className="skills-layout">
        <div className="stack">
          {skills.map((g) => (
            <section key={g.group}>
              <h3 className="group-title mono">{g.group}</h3>
              <div className="logo-grid">
                {g.items.map((i) => (
                  <button
                    key={i.name}
                    className={'logo-tile' + (picked === i.name ? ' on' : '')}
                    onClick={() => pick(i.name)}
                    aria-pressed={picked === i.name}
                  >
                    <Logo name={i.name} logo={i.logo} />
                    <span>{i.name}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="panel skill-detail" id="skill-detail" aria-live="polite">
          <div className="row">
            <Logo name={s.name} logo={s.logo} size={40} />
            <div>
              <h2>{s.name}</h2>
              <span className="mono dim small">{s.group}</span>
            </div>
          </div>
          <p>{s.note}</p>

          {usedAt.length > 0 && (
            <>
              <p className="mono dim small">used at work:</p>
              <ul className="bullets">
                {usedAt.map((e) => <li key={e.hash}>{e.title} · {e.org}</li>)}
              </ul>
            </>
          )}

          {usedIn.length > 0 && (
            <>
              <p className="mono dim small">used in projects:</p>
              <ul className="bullets">
                {usedIn.map((p) => <li key={p.id}>{p.title}</li>)}
              </ul>
            </>
          )}
        </aside>
      </div>}
    </div>
  );
}
