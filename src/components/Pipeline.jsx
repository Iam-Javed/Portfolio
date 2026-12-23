import { useEffect, useRef, useState } from 'react';
import { track } from '../track.js';

// How I ship code, shown as a GitHub Actions-style run you can trigger.
const STAGES = [
  { id: 'checkout', name: 'Checkout', plain: 'Grab the latest code', logs: ['$ git clone --depth 1 repo', 'HEAD is now at a3f9c21'] },
  { id: 'build', name: 'Build', plain: 'Package the app into a Docker image', logs: ['$ docker build -t app:a3f9c21 .', 'Successfully built image (142MB)'] },
  { id: 'test', name: 'Test', plain: 'Run the automated tests', logs: ['$ npm test -- --ci', '48 passed, 0 failed'] },
  { id: 'scan', name: 'Security scan', plain: 'Check the image for known vulnerabilities', logs: ['$ trivy image --severity HIGH,CRITICAL app:a3f9c21', '0 HIGH, 0 CRITICAL'] },
  { id: 'push', name: 'Push', plain: 'Store the image in AWS ECR', logs: ['$ docker push <account>.dkr.ecr.ap-south-1.amazonaws.com/app:a3f9c21', 'pushed'] },
  { id: 'deploy', name: 'Deploy', plain: 'Argo CD rolls it out to Kubernetes', logs: ['$ argocd app sync web', 'deployment.apps/web configured', 'Synced · Healthy'] },
  { id: 'monitor', name: 'Monitor', plain: 'Prometheus + Grafana watch it in production', logs: ['$ curl -s /healthz', '200 OK · p95 latency 84ms'] },
];

export default function Pipeline() {
  const [state, setState] = useState(() => STAGES.map(() => 'idle'));
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const [runNo, setRunNo] = useState(142);
  const cancelled = useRef(false);

  useEffect(() => () => { cancelled.current = true; }, []);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const run = async () => {
    if (running) return;
    track('pipeline_run', {});
    cancelled.current = false;
    setRunning(true);
    setLogs([]);
    setState(STAGES.map(() => 'queued'));
    for (let i = 0; i < STAGES.length; i++) {
      if (cancelled.current) return;
      setState((s) => s.map((v, j) => (j === i ? 'running' : v)));
      for (const line of STAGES[i].logs) {
        await sleep(450);
        if (cancelled.current) return;
        setLogs((l) => [...l, { stage: STAGES[i].name, line }]);
      }
      await sleep(250);
      setState((s) => s.map((v, j) => (j === i ? 'done' : v)));
    }
    setLogs((l) => [...l, { stage: 'done', line: `✔ run #${runNo} succeeded — shipped to production` }]);
    setRunNo((n) => n + 1);
    setRunning(false);
  };

  const icon = { idle: '○', queued: '○', running: '◌', done: '✔' };

  return (
    <div className="stack">
      <div className="panel pipe-head">
        <div>
          <p className="mono dim small">.github/workflows/deploy.yml · run #{runNo}</p>
          <h2>How I ship code to production</h2>
          <p className="dim">Every change goes through the same steps, automatically. Press the button to watch one go through.</p>
        </div>
        <button className="btn btn-green" onClick={run} disabled={running}>
          {running ? 'Running…' : '▶ Run pipeline'}
        </button>
      </div>

      <ol className="stages">
        {STAGES.map((s, i) => (
          <li key={s.id} className={'stage ' + state[i]}>
            <span className="stage-icon">{icon[state[i]]}</span>
            <div>
              <b>{s.name}</b>
              <span className="small dim">{s.plain}</span>
            </div>
          </li>
        ))}
      </ol>

      <div className="panel console" aria-live="polite">
        {logs.length === 0 ? (
          <span className="dim">Logs will show up here when the pipeline runs.</span>
        ) : (
          logs.map((l, i) => (
            <div key={i} className={l.stage === 'done' ? 'ok' : l.line.startsWith('$') ? 'cmd' : ''}>
              {l.line}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
