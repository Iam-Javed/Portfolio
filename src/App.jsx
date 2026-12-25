import { useEffect, useState } from 'react';
import { me } from './data.js';
import { track } from './track.js';
import { VERSION, TARGET } from './config.js';
import Overview from './components/Overview.jsx';
import Projects from './components/Projects.jsx';
import Pipeline from './components/Pipeline.jsx';
import Experience from './components/Experience.jsx';
import Skills from './components/Skills.jsx';
import Terminal from './components/Terminal.jsx';
import HireChat from './components/HireChat.jsx';
import './app.css';

const TABS = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: '◉', hint: 'who I am' },
  { id: 'projects', label: 'Projects', short: 'Projects', icon: '▦', hint: 'kubectl get deploy' },
  { id: 'pipeline', label: 'Pipeline', short: 'Pipeline', icon: '⟳', hint: 'how I ship' },
  { id: 'experience', label: 'Experience', short: 'Career', icon: '⎇', hint: 'git log' },
  { id: 'skills', label: 'Skills', short: 'Skills', icon: '✦', hint: 'what I use' },
  { id: 'terminal', label: 'Terminal', short: 'Shell', icon: '>_', hint: 'type commands' },
];

// iOS-style entrance: panels glide in as they scroll into view
function useReveal(dep) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const els = document.querySelectorAll('.main .panel, .main .logo-tile, .main .stage');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => { if (!el.classList.contains('in')) { el.classList.add('rv'); io.observe(el); } });
    return () => io.disconnect();
  }, [dep]);
}

function initialTab() {
  const h = location.hash.replace('#', '');
  return TABS.some((t) => t.id === h) ? h : 'overview';
}

export default function App() {
  const [tab, setTab] = useState(initialTab);
  const [chat, setChat] = useState(null); // null | 'bot' | 'hire'
  useReveal(tab);

  useEffect(() => {
    track('page_view', { tab });
    const onHash = () => setTab(initialTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id, from = 'nav') => {
    setTab(id);
    history.replaceState(null, '', '#' + id);
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    track('tab_open', { tab: id, from });
  };

  const openHire = (from) => {
    setChat('hire');
    track('hire_open', { from });
  };
  const openBot = (from) => {
    setChat('bot');
    track('bot_open', { from });
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => go('overview', 'logo')} aria-label="Home">
          <span className="prompt">javed@prod</span>
          <span className="dim">:~$</span>
        </button>
        <span className="status-pill" title="I'm open to work">
          <span className="dot" /> available for work
        </span>
        <button className="btn btn-green hire-top" onClick={() => openHire('topbar')}>
          Hire me
        </button>
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'tab' + (tab === t.id ? ' active' : '')}
            onClick={() => go(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            <span className="tab-icon" aria-hidden="true">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
            <span className="tab-short">{t.short}</span>
            <small>{t.hint}</small>
          </button>
        ))}
      </nav>

      <main className="main" key={tab}>
        {tab === 'overview' && <Overview go={go} openHire={openHire} openBot={openBot} />}
        {tab === 'projects' && <Projects />}
        {tab === 'pipeline' && <Pipeline />}
        {tab === 'experience' && <Experience />}
        {tab === 'skills' && <Skills openHire={openHire} />}
        {tab === 'terminal' && <Terminal go={go} openHire={openHire} />}
      </main>

      <footer className="footer">
        <span>
          © {new Date().getFullYear()} {me.name} · built by hand with React ·{' '}
          <a href={`https://github.com/Iam-Javed/Portfolio/releases/tag/${VERSION}`} target="_blank" rel="noopener noreferrer" className="mono">{VERSION}</a>
          {' '}on {TARGET === 'pages' ? 'GitHub Pages' : 'Vercel'}
        </span>
        <span className="links">
          <a href={me.links.github} target="_blank" rel="noopener noreferrer" onClick={() => track('link_click', { to: 'github', from: 'footer' })}>GitHub</a>
          <a href={me.links.linkedin} target="_blank" rel="noopener noreferrer" onClick={() => track('link_click', { to: 'linkedin', from: 'footer' })}>LinkedIn</a>
          <a href={me.links.upwork} target="_blank" rel="noopener noreferrer" onClick={() => track('link_click', { to: 'upwork', from: 'footer' })}>Upwork</a>
        </span>
      </footer>

      {!chat && (
        <button className="chat-fab" onClick={() => openBot('floating')} aria-label="Ask JaskAi about Javed">
          <span className="fab-dot" aria-hidden="true" />💬 <span className="fab-label">Ask JaskAi</span>
        </button>
      )}
      {chat && <HireChat key={chat} startHire={chat === 'hire'} go={go} onClose={() => setChat(null)} />}
    </div>
  );
}
