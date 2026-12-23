import { useEffect, useMemo, useRef, useState } from 'react';
import { me } from '../data.js';
import { track } from '../track.js';
import { API, asset } from '../config.js';

// My DevOps solar system.
// I'm the sun. Every planet is a tool I use, grouped into orbits by what it's for.
// Orbit speed comes from that tool's latest GitHub release: the fresher the release,
// the faster the planet moves. Release data is live from /api/releases.

const RINGS = [
  { label: 'cloud & containers', r: 0.3 },
  { label: 'ci/cd & gitops', r: 0.48 },
  { label: 'observability & security', r: 0.66 },
  { label: 'os & scripting', r: 0.84 },
];

const PLANETS = [
  { key: 'amazonwebservices', name: 'AWS', ring: 0, note: 'My main cloud: EC2, S3, RDS, IAM, VPC, ECR, Route 53.' },
  { key: 'docker', name: 'Docker', ring: 0, note: 'Every app I ship starts as an image.' },
  { key: 'kubernetes', name: 'Kubernetes', ring: 0, note: 'EKS and kOps clusters, day to day.' },
  { key: 'terraform', name: 'Terraform', ring: 0, note: 'AWS infra as code. 70% faster setup.' },
  { key: 'azure', name: 'Azure', ring: 0, note: 'Blob Storage migrations with AzCopy.' },
  { key: 'githubactions', name: 'GitHub Actions', ring: 1, note: 'GH-200 certified. Reusable workflows.' },
  { key: 'jenkins', name: 'Jenkins', ring: 1, note: 'Release pipelines, staging → prod.' },
  { key: 'argocd', name: 'Argo CD', ring: 1, note: 'GitOps deploys at work and in my projects.' },
  { key: 'helm', name: 'Helm', ring: 1, note: 'Every app packaged as a chart.' },
  { key: 'ansible', name: 'Ansible', ring: 1, note: 'Config and self-healing playbooks.' },
  { key: 'kops', name: 'kOps', ring: 1, text: 'kO', note: 'Building Kubernetes clusters on AWS.' },
  { key: 'prometheus', name: 'Prometheus', ring: 2, note: 'Metrics and alert rules.' },
  { key: 'grafana', name: 'Grafana', ring: 2, note: 'Dashboards people actually look at.' },
  { key: 'grafanaloki', name: 'Loki', ring: 2, note: 'Logs, next to the metrics.' },
  { key: 'jaegertracing', name: 'Jaeger', ring: 2, note: 'Tracing slow requests.' },
  { key: 'alertmanager', name: 'Alertmanager', ring: 2, text: 'AM', note: 'Routes alerts, triggers auto-fixes.' },
  { key: 'trivy', name: 'Trivy', ring: 2, text: 'Tv', note: 'Image scans in every pipeline.' },
  { key: 'sonarqube', name: 'SonarQube', ring: 2, note: 'Quality gates before merge.' },
  { key: 'linux', name: 'Linux', ring: 3, note: 'Where everything runs.' },
  { key: 'bash', name: 'Bash', ring: 3, note: 'Glue for everything.' },
  { key: 'python', name: 'Python', ring: 3, note: 'Automation and small APIs.' },
  { key: 'git', name: 'Git', ring: 3, note: 'If it is not in Git, it does not exist.' },
];

const DAY = 86400000;
const daysSince = (iso) => (iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / DAY)) : null);
// fresher release → shorter orbit period (faster). No data → slow and steady.
const periodFor = (days) => (days == null ? 140 : Math.min(150, 26 + days * 0.9));
const ago = (d) => (d == null ? 'no release data' : d === 0 ? 'released today' : d === 1 ? 'released yesterday' : d < 60 ? `released ${d} days ago` : `released ${Math.round(d / 30)} months ago`);

export default function Galaxy({ openHire }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({ planets: [], hover: null, selected: null });
  const [releases, setReleases] = useState({});
  const [selected, setSelected] = useState(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/releases`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setReleases(d.releases || {}))
      .catch(() => {});
  }, []);

  const planets = useMemo(() => {
    const perRing = [0, 0, 0, 0];
    const counts = [0, 0, 0, 0];
    PLANETS.forEach((p) => counts[p.ring]++);
    return PLANETS.map((p) => {
      const rel = releases[p.key] || {};
      const days = daysSince(rel.date);
      const idx = perRing[p.ring]++;
      return {
        ...p,
        version: rel.version || null,
        days,
        period: periodFor(days),
        angle: (idx / counts[p.ring]) * Math.PI * 2 + p.ring * 0.7,
      };
    });
  }, [releases]);

  // keep animation angles when release data arrives
  useEffect(() => {
    const old = stateRef.current.planets;
    stateRef.current.planets = planets.map((p) => {
      const prev = old.find((o) => o.key === p.key);
      return { ...p, angle: prev ? prev.angle : p.angle, spin: prev ? prev.spin : Math.random() * 6 };
    });
  }, [planets]);

  useEffect(() => {
    stateRef.current.selected = selected;
  }, [selected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now(), visible = true, stars = [], sky = null;

    const imgs = {};
    const sun = new Image();
    sun.src = me.photo;
    const logo = (key) => {
      if (!imgs[key]) { imgs[key] = new Image(); imgs[key].src = asset(`logos/${key}.svg`); }
      return imgs[key];
    };

    const paintSky = () => {
      sky = document.createElement('canvas');
      sky.width = W * dpr; sky.height = H * dpr;
      const s = sky.getContext('2d');
      s.scale(dpr, dpr);
      s.fillStyle = '#05070b';
      s.fillRect(0, 0, W, H);
      // the milky way: a soft tilted band of light
      s.save();
      s.translate(W / 2, H / 2);
      s.rotate(-0.42);
      const band = s.createLinearGradient(0, -H * 0.35, 0, H * 0.35);
      band.addColorStop(0, 'rgba(88,166,255,0)');
      band.addColorStop(0.42, 'rgba(120,140,220,0.10)');
      band.addColorStop(0.5, 'rgba(210,190,255,0.16)');
      band.addColorStop(0.58, 'rgba(120,140,220,0.10)');
      band.addColorStop(1, 'rgba(88,166,255,0)');
      s.fillStyle = band;
      s.fillRect(-W, -H * 0.35, W * 2, H * 0.7);
      for (let i = 0; i < 900; i++) {
        const x = (Math.random() - 0.5) * W * 1.8;
        const y = (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.18;
        s.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
        s.fillRect(x, y, Math.random() * 1.2, Math.random() * 1.2);
      }
      s.restore();
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = wrap.clientWidth;
      H = Math.round(Math.min(Math.max(W * (W < 600 ? 0.88 : 0.62), 340), 640));
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      stars = Array.from({ length: Math.round((W * H) / 2600) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + 0.2, t: Math.random() * 6, s: 0.5 + Math.random() * 1.5,
      }));
      paintSky();
    };

    const geom = () => {
      const cx = W / 2, cy = H / 2;
      const small = W < 600;
      const rx = Math.min(W * (small ? 0.56 : 0.48), 560);
      const tilt = small ? 0.78 : 0.42; // flatten orbits for a 3D look
      return { cx, cy, rx, ry: rx * tilt, unit: Math.min(W, 900) };
    };

    const planetPos = (p, g) => {
      const R = RINGS[p.ring].r;
      const x = g.cx + Math.cos(p.angle) * g.rx * R;
      const y = g.cy + Math.sin(p.angle) * g.ry * R;
      const depth = (Math.sin(p.angle) + 1) / 2; // 0 = far, 1 = near
      const base = g.unit < 600 ? 11 : 17;
      return { x, y, depth, size: base * (0.72 + depth * 0.45) };
    };

    const drawPlanet = (p, g, t) => {
      const { x, y, size, depth } = planetPos(p, g);
      p._hit = { x, y, r: size + 6 };
      const st = stateRef.current;
      const isSel = st.selected === p.key;
      const isHover = st.hover === p.key;
      ctx.globalAlpha = 0.55 + depth * 0.45;
      if (isSel || isHover) {
        ctx.beginPath();
        ctx.arc(x, y, size + 7, 0, Math.PI * 2);
        ctx.strokeStyle = isSel ? '#3fb950' : 'rgba(88,166,255,.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = p.text ? '#1c2128' : '#f6f8fa';
      ctx.fill();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t / 1000 + p.spin) * 0.25); // each planet wobbles on its own axis
      if (p.text) {
        ctx.fillStyle = '#c9d1d9';
        ctx.font = `700 ${Math.round(size * 0.75)}px ui-monospace, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.text, 0, 1);
      } else {
        const im = logo(p.key);
        if (im.complete && im.naturalWidth) ctx.drawImage(im, -size * 0.68, -size * 0.68, size * 1.36, size * 1.36);
      }
      ctx.restore();
      if (isSel || isHover || g.unit >= 900) {
        ctx.font = '11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = isSel ? '#3fb950' : 'rgba(201,209,217,.75)';
        ctx.fillText(p.name, x, y + size + 13);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const g = geom();
      const st = stateRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(sky, 0, 0, W, H);
      for (const s of stars) {
        s.t += dt * s.s;
        ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.abs(Math.sin(s.t)) * 0.6})`;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      // orbits
      RINGS.forEach((ring, i) => {
        ctx.beginPath();
        ctx.ellipse(g.cx, g.cy, g.rx * ring.r, g.ry * ring.r, 0, 0, Math.PI * 2);
        ctx.setLineDash([3, 6]);
        ctx.strokeStyle = 'rgba(139,148,158,.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        if (g.unit >= 600) {
          ctx.font = '10px ui-monospace, monospace';
          ctx.fillStyle = 'rgba(139,148,158,.6)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(`ring ${i} · ${ring.label}`, g.cx, g.cy - g.ry * ring.r - 5);
        }
      });

      if (!calm) st.planets.forEach((p) => { if (st.selected !== p.key) p.angle += ((Math.PI * 2) / p.period) * dt; });

      // far planets, sun, near planets (so planets pass behind and in front of me)
      const far = st.planets.filter((p) => Math.sin(p.angle) < 0);
      const near = st.planets.filter((p) => Math.sin(p.angle) >= 0);
      far.forEach((p) => drawPlanet(p, g, now));

      const sr = g.unit < 600 ? 26 : 46;
      const glow = ctx.createRadialGradient(g.cx, g.cy, sr * 0.6, g.cx, g.cy, sr * 2.6);
      glow.addColorStop(0, 'rgba(255,196,84,.55)');
      glow.addColorStop(0.4, 'rgba(255,140,40,.18)');
      glow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(g.cx, g.cy, sr * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(g.cx, g.cy, sr, 0, Math.PI * 2); ctx.clip();
      if (sun.complete && sun.naturalWidth) {
        const k = (sr * 2) / sun.naturalWidth;
        ctx.drawImage(sun, g.cx - sr, g.cy - sr, sr * 2, sun.naturalHeight * k);
      } else { ctx.fillStyle = '#ffb347'; ctx.fill(); }
      ctx.restore();
      ctx.beginPath(); ctx.arc(g.cx, g.cy, sr, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffc554'; ctx.lineWidth = 2; ctx.stroke();

      near.forEach((p) => drawPlanet(p, g, now));

      if (visible) raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const pick = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left, y = clientY - rect.top;
      const hits = stateRef.current.planets.filter((p) => p._hit && Math.hypot(p._hit.x - x, p._hit.y - y) < p._hit.r);
      hits.sort((a, b) => Math.sin(b.angle) - Math.sin(a.angle)); // nearest first
      return hits[0] || null;
    };
    const onMove = (e) => {
      const p = pick(e.clientX, e.clientY);
      stateRef.current.hover = p ? p.key : null;
      canvas.style.cursor = p ? 'pointer' : 'default';
    };
    const onClick = (e) => {
      const p = pick(e.clientX, e.clientY);
      const cur = stateRef.current.selected;
      const next = p ? (cur === p.key ? null : p.key) : null;
      if (next) track('planet_open', { skill: p.name });
      setSelected(next);
    };

    resize();
    start();
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting && !document.hidden; visible ? start() : stop(); });
    io.observe(canvas);
    const onVis = () => { visible = !document.hidden; visible ? start() : stop(); };
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('click', onClick);

    return () => {
      stop(); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
    };
  }, []);

  const sel = planets.find((p) => p.key === selected);
  const sorted = [...planets].sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));

  return (
    <section className="galaxy">
      <div className="galaxy-head">
        <p className="mono small"><span className="ok">javed@prod:~$</span> kubectl get planets --watch</p>
        <p className="dim small">I'm the sun ☀️ · every planet is a tool I use · <b className="ok">faster orbit = newer release</b> · tap a planet</p>
      </div>

      <div className="galaxy-stage" ref={wrapRef}>
        <canvas ref={canvasRef} role="img" aria-label="Solar system: Javed at the centre, his DevOps tools orbiting as planets" />
        {sel && (
          <div className="planet-card" role="dialog" aria-label={sel.name}>
            <button className="chat-close" onClick={() => setSelected(null)} aria-label="Close">✕</button>
            <p className="mono dim small">$ kubectl describe planet/{sel.key}</p>
            <h3>{sel.name}</h3>
            <p className="small">{sel.note}</p>
            <dl className="kv mono small">
              <dt>orbit</dt><dd>ring {sel.ring} · {RINGS[sel.ring].label}</dd>
              <dt>latest</dt><dd>{sel.version || '—'}</dd>
              <dt>release</dt><dd>{ago(sel.days)}</dd>
              <dt>period</dt><dd>{Math.round(sel.period)}s per orbit</dd>
            </dl>
          </div>
        )}
      </div>

      <div className="galaxy-foot">
        <button className="btn" onClick={() => { setShowTable((v) => !v); track('planet_table', {}); }}>
          {showTable ? '▾' : '▸'} kubectl get planets --sort-by=.lastRelease
        </button>
        <button className="btn btn-green" onClick={() => openHire('galaxy')}>Hire me</button>
      </div>

      {showTable && (
        <div className="panel table-wrap">
          <table className="ktable">
            <thead><tr><th>PLANET</th><th>RING</th><th>LATEST</th><th>RELEASED</th><th>ORBIT</th></tr></thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.key} className={selected === p.key ? 'sel' : ''} onClick={() => setSelected(p.key)}>
                  <td className="mono">{p.name}</td>
                  <td className="mono dim">{p.ring}</td>
                  <td className="mono">{p.version || '—'}</td>
                  <td className="small">{ago(p.days)}</td>
                  <td className="mono dim">{Math.round(p.period)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
