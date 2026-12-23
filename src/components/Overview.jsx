import { useEffect, useRef } from 'react';
import { me, metrics, certs, experience, projects, repos } from '../data.js';
import { track } from '../track.js';
import Spark from './Spark.jsx';
import Logo from './Logo.jsx';

// Home: a recruiter should know who I am, what I do and how to reach me in 5 seconds.
// Styled like the dashboards I use every day (Argo CD app tiles, Grafana stat panels).

const STACK = [
  ['AWS', 'amazonwebservices'], ['Kubernetes', 'kubernetes'], ['Docker', 'docker'], ['Terraform', 'terraform'],
  ['Argo CD', 'argocd'], ['Helm', 'helm'], ['GitHub Actions', 'githubactions'], ['Jenkins', 'jenkins'],
  ['Ansible', 'ansible'], ['Prometheus', 'prometheus'], ['Grafana', 'grafana'], ['Azure', 'azure'],
  ['Python', 'python'], ['Linux', 'linux'],
];

export default function Overview({ go, openHire, openBot }) {
  const now = experience[0];
  const prev = experience[1];
  const featured = projects.slice(0, 3);
  const heroRef = useRef(null);

  // the hero already has its own buttons, so hide the floating chat button while it's on screen
  useEffect(() => {
    const el = heroRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => document.body.classList.toggle('hero-visible', e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); document.body.classList.remove('hero-visible'); };
  }, []);

  return (
    <div className="stack home">
      {/* ---------- hero ---------- */}
      <section className="panel hero2" ref={heroRef}>
        <div className="hero2-photo">
          <img src={me.photo} alt={me.name} width="132" height="132" />
          <span className="live" title="open to work" />
        </div>
        <div className="hero2-text">
          <p className="mono dim small">$ kubectl describe engineer javed</p>
          <h1>{me.name}</h1>
          <p className="role">DevOps Engineer <span className="dim">·</span> AWS <span className="dim">·</span> Kubernetes <span className="dim">·</span> Terraform <span className="dim">·</span> CI/CD</p>
          <p className="lead">{me.intro}</p>
          <ul className="badges">
            <li className="b-ok">● Open to work</li>
            <li>📍 {me.location}</li>
            <li>🧭 On-site · Hybrid · Remote</li>
            <li>⏱ {me.years} yrs experience</li>
          </ul>
          <div className="cta">
            <button className="btn btn-green btn-lg" onClick={() => openHire('hero')}>Hire me</button>
            <button className="btn btn-lg" onClick={() => openBot('hero')}>💬 Ask assistant</button>
            <a className="btn btn-lg btn-ghost" href={me.links.resume} target="_blank" rel="noopener noreferrer" onClick={() => track('resume_click', { from: 'hero' })}>Resume ↗</a>
          </div>
        </div>
      </section>

      {/* ---------- argo-cd style status tiles ---------- */}
      <section>
        <h2 className="h2 mono"><span className="ok">$</span> argocd app list <span className="dim small">· tap a tile</span></h2>
        <div className="apps">
          <button className="panel app-tile" onClick={() => go('experience', 'tile')}>
            <span className="app-k">current-role</span>
            <b>{now.title}</b>
            <span className="dim small">{now.org} · since {now.when.split(' – ')[0]}</span>
            <span className="health"><i className="h-ok" />Healthy <i className="h-sync" />Synced</span>
          </button>
          <button className="panel app-tile" onClick={() => go('experience', 'tile')}>
            <span className="app-k">previous</span>
            <b>{prev.title}</b>
            <span className="dim small">{prev.org} · promoted in 12 months</span>
            <span className="health"><i className="h-ok" />Completed</span>
          </button>
          <button className="panel app-tile" onClick={() => go('projects', 'tile')}>
            <span className="app-k">projects</span>
            <b>{repos.length} public repos</b>
            <span className="dim small">{projects.length} production-style DevOps builds</span>
            <span className="health"><i className="h-ok" />{projects.length}/{projects.length} running</span>
          </button>
          <button className="panel app-tile" onClick={() => go('skills', 'tile')}>
            <span className="app-k">certifications</span>
            <b>{certs.length} certified</b>
            <span className="dim small">{certs.map((c) => c.code).join(' · ')}</span>
            <span className="health"><i className="h-ok" />Verified</span>
          </button>
        </div>
      </section>

      {/* ---------- grafana style impact ---------- */}
      <section>
        <h2 className="h2">Impact <span className="dim small">· Tech Mahindra, production</span></h2>
        <div className="grid-4">
          {metrics.map((m) => (
            <div className="panel metric" key={m.key}>
              <span className="mono dim small">{m.key}</span>
              <span className="metric-val">{m.value === 0 ? '0' : `−${m.value}`}<small>{m.unit}</small></span>
              <span className="small ok">{m.note}</span>
              <Spark data={m.trend} />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- stack ---------- */}
      <section className="panel">
        <h2 className="h2">Daily toolkit</h2>
        <ul className="stack-row">
          {STACK.map(([n, l]) => (
            <li key={n}><Logo name={n} logo={l} size={24} /><span>{n}</span></li>
          ))}
        </ul>
      </section>

      {/* ---------- featured projects ---------- */}
      <section>
        <div className="sec-head">
          <h2 className="h2">Featured projects</h2>
          <button className="linklike small" onClick={() => go('projects', 'featured')}>all projects →</button>
        </div>
        <div className="feat">
          {featured.map((p) => (
            <button key={p.id} className="panel feat-card" onClick={() => { track('project_open', { project: p.id, from: 'home' }); go('projects', 'featured'); }}>
              <span className="mono dim small">deploy/{p.name}</span>
              <b>{p.title}</b>
              <span className="small">{p.why}</span>
              <span className="chips">{p.stack.slice(0, 4).map((t) => <span className="chip" key={t}>{t}</span>)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- certifications ---------- */}
      <section>
        <h2 className="h2">Certifications</h2>
        <div className="grid-4">
          {certs.map((c) => (
            <div className="panel cert" key={c.code}>
              <span className={'cert-badge ' + c.short.toLowerCase()}>{c.short}</span>
              <div><b>{c.name}</b><span className="mono dim small">{c.code} · {c.when}</span></div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- closing CTA ---------- */}
      <section className="panel cta-band">
        <div>
          <b>Need someone to own your pipelines and Kubernetes?</b>
          <span className="dim small">Full-time roles or freelance work. Replies within 24 hours.</span>
        </div>
        <div className="cta">
          <button className="btn btn-green" onClick={() => openHire('band')}>Hire me</button>
          <button className="btn" onClick={() => openBot('band')}>💬 Ask a question</button>
        </div>
      </section>
    </div>
  );
}
