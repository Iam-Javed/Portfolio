import { useEffect, useRef, useState } from 'react';
import { projects } from '../data.js';
import AllRepos from './AllRepos.jsx';
import { track } from '../track.js';

// A k9s / kubectl-style list. Click a row to describe it.
// "Kill pod" shows the self-healing idea: it crashes, then comes back on its own.
export default function Projects() {
  const [selected, setSelected] = useState(projects[0].id);
  const [status, setStatus] = useState(() => Object.fromEntries(projects.map((p) => [p.id, 'Running'])));
  const [restarts, setRestarts] = useState(() => Object.fromEntries(projects.map((p) => [p.id, 0])));
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const p = projects.find((x) => x.id === selected);

  const open = (id) => {
    setSelected(id);
    track('project_open', { project: id });
    if (window.innerWidth < 900) {
      setTimeout(() => { document.getElementById('describe')?.scrollIntoView({ behavior: 'smooth' }); }, 50);
    }
  };

  const kill = (id) => {
    if (status[id] !== 'Running') return;
    track('pod_kill', { project: id });
    setStatus((s) => ({ ...s, [id]: 'Terminating' }));
    timers.current.push(
      setTimeout(() => setStatus((s) => ({ ...s, [id]: 'ContainerCreating' })), 1200),
      setTimeout(() => {
        setStatus((s) => ({ ...s, [id]: 'Running' }));
        setRestarts((r) => ({ ...r, [id]: r[id] + 1 }));
      }, 3000)
    );
  };

  return (
    <div className="stack">
      <p className="mono dim small">$ kubectl get deployments -n portfolio <span className="hint">← click any row</span></p>

      <div className="panel table-wrap">
        <table className="ktable">
          <thead>
            <tr><th>NAME</th><th>READY</th><th>STATUS</th><th>RESTARTS</th><th>AGE</th></tr>
          </thead>
          <tbody>
            {projects.map((x) => (
              <tr key={x.id} className={selected === x.id ? 'sel' : ''} onClick={() => open(x.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open(x.id)}>
                <td className="mono">{x.name}</td>
                <td className="mono">{status[x.id] === 'Running' ? `${x.replicas}/${x.replicas}` : `0/${x.replicas}`}</td>
                <td><span className={'st st-' + status[x.id].toLowerCase()}>{status[x.id]}</span></td>
                <td className="mono">{restarts[x.id]}</td>
                <td className="mono dim">{x.age}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="panel describe" id="describe">
        <div className="describe-head">
          <div>
            <p className="mono dim small">$ kubectl describe deploy/{p.name}</p>
            <h2>{p.title}</h2>
          </div>
          <div className="row">
            <button className="btn btn-red" onClick={() => kill(p.id)} disabled={status[p.id] !== 'Running'} title="Watch it heal itself">
              {status[p.id] === 'Running' ? '💥 Kill pod' : 'healing…'}
            </button>
            <a className="btn" href={p.repo} target="_blank" rel="noopener noreferrer" onClick={() => track('repo_click', { project: p.id })}>
              View code on GitHub ↗
            </a>
          </div>
        </div>

        <p className="why">“{p.why}”</p>
        <p>{p.what}</p>

        <p className="mono dim small">flow:</p>
        <ol className="flow">
          {p.flow.map((step, i) => (
            <li key={i}><span>{step}</span></li>
          ))}
        </ol>

        <div className="chips">
          {p.stack.map((s) => <span className="chip" key={s}>{s}</span>)}
        </div>
      </section>

      <AllRepos />
    </div>
  );
}
