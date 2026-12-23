import { useState } from 'react';
import { experience, skills } from '../data.js';
import { track } from '../track.js';
import Logo from './Logo.jsx';

const logoName = Object.fromEntries(skills.flatMap((g) => g.items).filter((i) => i.logo).map((i) => [i.logo, i.name]));
const extra = { c: 'C', java: 'Java', kotlin: 'Kotlin', nodejs: 'Node.js' };

// git log style. Tap a commit to expand it.
export default function Experience() {
  const [open, setOpen] = useState(experience[0].hash);

  const toggle = (hash) => {
    const next = open === hash ? null : hash;
    setOpen(next);
    if (next) track('experience_open', { role: experience.find((e) => e.hash === hash).title });
  };

  return (
    <div className="stack">
      <p className="mono dim small">$ git log --graph career <span className="hint">← tap a commit to expand</span></p>
      <ol className="gitlog">
        {experience.map((e) => {
          const isOpen = open === e.hash;
          return (
            <li key={e.hash} className={'panel commit' + (isOpen ? ' open' : '') + (e.current ? ' current' : '')}>
              <button className="commit-head" onClick={() => toggle(e.hash)} aria-expanded={isOpen}>
                <div className="commit-line">
                  <span className="hash mono">{e.hash}</span>
                  <span className="ref mono">{e.ref}</span>
                  {e.current && <span className="st st-running">current</span>}
                  <span className="dim small mono">{e.when}</span>
                </div>
                <h3>{e.title} <span className="dim">· {e.org}</span></h3>
                <p className="dim small">{e.place} · {e.summary}</p>
                <span className="chev" aria-hidden="true">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="commit-body">
                  <ul className="bullets">
                    {e.points.map((pt) => <li key={pt}>{pt}</li>)}
                  </ul>
                  {e.tools?.length > 0 && (
                    <div className="tool-row">
                      {e.tools.map((t) => (
                        <span className="tool" key={t} title={logoName[t] || extra[t] || t}>
                          <Logo name={t} logo={t} size={20} />
                          <small>{logoName[t] || extra[t] || t}</small>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
