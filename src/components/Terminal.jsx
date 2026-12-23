import { useEffect, useRef, useState } from 'react';
import { me, projects, experience, skills, certs } from '../data.js';
import { track } from '../track.js';

const QUICK = ['help', 'whoami', 'projects', 'skills', 'experience', 'certs', 'hire'];

export default function Terminal({ go, openHire }) {
  const [lines, setLines] = useState([
    { t: 'out', v: `Welcome to javed@prod. Type "help" or tap a command below.` },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [hIdx, setHIdx] = useState(-1);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [lines]);

  const commands = {
    help: () => [
      'available commands:',
      '  whoami       who I am',
      '  projects     things I have built',
      '  skills       tools I use',
      '  experience   where I have worked',
      '  certs        my certifications',
      '  resume       open my resume',
      '  github       open my GitHub',
      '  hire         send me a message',
      '  clear        clean the screen',
    ],
    whoami: () => [`${me.name} — ${me.role}, ${me.location}`, me.intro],
    projects: () => [
      'NAME                    STACK',
      ...projects.map((p) => `${p.name.padEnd(24)}${p.stack.slice(0, 3).join(', ')}`),
      '',
      'tip: open the Projects tab to read about each one.',
    ],
    skills: () => skills.map((s) => `${(s.group + ':').padEnd(16)}${s.items.join(', ')}`),
    experience: () => experience.map((e) => `${e.when.padEnd(22)}${e.title} · ${e.org}`),
    certs: () => certs.map((c) => `✔ ${c.name} (${c.code}, ${c.when})`),
    resume: () => { track('resume_click', { from: 'terminal' }); window.open(me.links.resume, '_blank', 'noopener'); return ['opening resume…']; },
    github: () => { track('link_click', { to: 'github', from: 'terminal' }); window.open(me.links.github, '_blank', 'noopener'); return ['opening github…']; },
    hire: () => { openHire('terminal'); return ['opening chat… say hi 👋']; },
    ls: () => ['projects/  skills.yaml  experience.log  certs/  resume.pdf'],
    date: () => [new Date().toString()],
    pwd: () => ['/home/javed/portfolio'],
    'kubectl get pods': () => projects.map((p) => `${p.name}-7d9f8c   ${p.replicas}/${p.replicas}   Running   0`),
    'sudo hire javed': () => { openHire('sudo'); return ['[sudo] permission granted. good choice 😄']; },
    'rm -rf /': () => ['nice try. this is production 🙂'],
    exit: () => ['there is no exit. only more pipelines.'],
  };

  const run = (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    track('terminal_command', { cmd: cmd.slice(0, 40) });
    setHistory((h) => [cmd, ...h].slice(0, 50));
    setHIdx(-1);
    if (cmd === 'clear') { setLines([]); return; }
    const tabTarget = { 'cd projects': 'projects', 'cd skills': 'skills', 'cd experience': 'experience' }[cmd];
    if (tabTarget) { go(tabTarget, 'terminal'); return; }
    const fn = commands[cmd];
    const out = fn ? fn() : [`command not found: ${cmd}. type "help" to see what works.`];
    setLines((l) => [...l, { t: 'in', v: cmd }, ...out.map((v) => ({ t: fn ? 'out' : 'err', v }))]);
  };

  const onKey = (e) => {
    if (e.key === 'Enter') { run(input); setInput(''); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); const i = Math.min(hIdx + 1, history.length - 1); if (history[i]) { setHIdx(i); setInput(history[i]); } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); const i = hIdx - 1; setHIdx(i); setInput(i >= 0 ? history[i] : ''); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const match = Object.keys(commands).concat('clear').find((c) => c.startsWith(input.toLowerCase()) && input);
      if (match) setInput(match);
    }
  };

  return (
    <div className="stack">
      <div className="term panel" onClick={() => inputRef.current?.focus()}>
        <div className="term-bar">
          <span className="tl r" /><span className="tl y" /><span className="tl g" />
          <span className="mono dim small">javed@prod: ~/portfolio</span>
        </div>
        <div className="term-body" role="log">
          {lines.map((l, i) => (
            <div key={i} className={'tl-' + l.t}>
              {l.t === 'in' ? <><span className="ok">javed@prod:~$</span> {l.v}</> : l.v}
            </div>
          ))}
          <div className="term-input">
            <span className="ok">javed@prod:~$</span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              aria-label="Type a command"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              maxLength={80}
            />
          </div>
          <div ref={endRef} />
        </div>
      </div>
      <div className="row">
        <span className="small dim">Not into typing? Tap one:</span>
        {QUICK.map((q) => (
          <button key={q} className="chip chip-btn mono" onClick={() => run(q)}>{q}</button>
        ))}
      </div>
    </div>
  );
}
