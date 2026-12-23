import { useEffect, useRef, useState } from 'react';
import { me } from '../data.js';
import { track } from '../track.js';
import { answer, GREETING } from '../bot.js';
import { API, asset } from '../config.js';

// One chat window, two modes:
//  - bot:  answers questions about me from data.js (no AI service, nothing invented)
//  - hire: asks name → email → message, then POSTs to /api/contact, which emails me
const STEPS = [
  { key: 'name', ask: "Great, I'll pass it to Javed. What's your name?", placeholder: 'Your name', type: 'text', max: 80 },
  { key: 'email', ask: 'Thanks, {name}. Which email should he reply to?', placeholder: 'you@company.com', type: 'email', max: 120 },
  { key: 'message', ask: 'What would you like to tell him? A role, a project, anything.', placeholder: 'A role, a project, a pipeline that keeps breaking…', type: 'textarea', max: 2000 },
];
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export default function HireChat({ onClose, startHire = false, go }) {
  const [mode, setMode] = useState(startHire ? 'hire' : 'bot');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [msgs, setMsgs] = useState(() => (startHire ? [{ from: 'bot', text: STEPS[0].ask.replace("Great, I'll pass it to Javed. ", "Hi! 👋 Let's get your message to Javed. ") }] : [{ from: 'bot', ...GREETING }]));
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [msgs, typing]);
  useEffect(() => { if (window.innerWidth > 700) inputRef.current?.focus(); }, [step, mode]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    document.body.classList.add('chat-open');
    return () => { window.removeEventListener('keydown', esc); document.body.classList.remove('chat-open'); };
  }, [onClose]);

  const botSay = (m, delay = 420) => {
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((x) => [...x, { from: 'bot', ...m }]); }, delay);
  };

  const startHireFlow = () => {
    setMode('hire');
    setStep(0);
    track('hire_open', { from: 'bot' });
    botSay({ text: STEPS[0].ask });
  };

  const runAction = (a) => {
    if (a === 'hire') return startHireFlow();
    if (a === 'resume') { track('resume_click', { from: 'bot' }); window.open(me.links.resume, '_blank', 'noopener'); return; }
    if (a === 'github') { track('link_click', { to: 'github', from: 'bot' }); window.open(me.links.github, '_blank', 'noopener'); return; }
    if (a.startsWith('tab:')) { go?.(a.slice(4), 'bot'); if (window.innerWidth <= 700) onClose(); }
  };

  const ask = (text) => {
    setMsgs((x) => [...x, { from: 'you', text }]);
    const a = answer(text);
    if (!a) return;
    track('bot_ask', { topic: a.intent });
    if (a.action === 'hire') { botSay({ text: a.text }); setTimeout(startHireFlow, 500); return; }
    botSay({ text: a.text, chips: a.chips });
  };

  const onChip = (c) => {
    if (sending) return;
    if (c.action) { if (c.action === 'hire') setMsgs((x) => [...x, { from: 'you', text: c.label.replace(/^\S+\s/, '') }]); runAction(c.action); }
    else ask(c.label.replace(/^\S+\s/, ''));
  };

  const send = async (finalForm) => {
    setSending(true);
    setMsgs((m) => [...m, { from: 'bot', text: 'Sending…', temp: true }]);
    try {
      const res = await fetch(`${API}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(finalForm) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'failed');
      track('hire_message_sent', {});
      setMsgs((m) => [...m.filter((x) => !x.temp), { from: 'bot', text: `Sent ✅ Thanks ${finalForm.name}! Javed will reply to ${finalForm.email} within 24 hours.\nAnything else you'd like to know meanwhile?`, chips: GREETING.chips.slice(0, 5) }]);
    } catch {
      track('hire_message_failed', {});
      setMsgs((m) => [...m.filter((x) => !x.temp), { from: 'bot', text: "That didn't go through. Please try again in a minute, or reach him on LinkedIn.", chips: [{ label: '🔁 Try again', action: 'hire' }] }]);
    } finally {
      setSending(false);
      setMode('bot');
      setStep(0);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    if (mode === 'bot') { setValue(''); ask(v); return; }
    const cur = STEPS[step];
    if (cur.key === 'email' && !emailOk(v)) { setError('That email looks off. Mind checking it?'); return; }
    if (cur.key === 'message' && v.length < 10) { setError('A little more detail, please (10+ characters).'); return; }
    setError('');
    const next = { ...form, [cur.key]: v.slice(0, cur.max) };
    setForm(next);
    setMsgs((m) => [...m, { from: 'you', text: v }]);
    setValue('');
    if (step < STEPS.length - 1) {
      const n = step + 1;
      setStep(n);
      botSay({ text: STEPS[n].ask.replace('{name}', next.name) }, 300);
    } else {
      send(next);
    }
  };

  const cur = mode === 'hire' ? STEPS[step] : { type: 'text', placeholder: 'Ask about skills, projects, availability…', max: 200 };
  const lastChipIdx = msgs.map((m) => !!m.chips).lastIndexOf(true);

  return (
    <div className="chat" role="dialog" aria-label="Chat with Javed's assistant">
      <div className="chat-head">
        <span className="chat-avatar-wrap"><img src={asset('img/javed.webp')} alt="" className="chat-avatar" width="36" height="36" /><i /></span>
        <div>
          <b>Ask Javed</b>
          <span className="small dim">{mode === 'hire' ? 'writing a message to Javed' : 'assistant · answers from his resume'}</span>
        </div>
        <button className="chat-close" onClick={onClose} aria-label="Close chat">✕</button>
      </div>

      <div className="chat-body">
        {msgs.map((m, i) => (
          <div key={i} className={'msg-row ' + m.from}>
            <div className={'bubble ' + m.from}>{m.text}</div>
            {m.chips && i === lastChipIdx && mode === 'bot' && !typing && (
              <div className="chat-chips">
                {m.chips.map((c) => <button key={c.label} className="chat-chip" onClick={() => onChip(c)}>{c.label}</button>)}
              </div>
            )}
          </div>
        ))}
        {typing && <div className="bubble bot typing" aria-label="typing"><span /><span /><span /></div>}
        <div ref={endRef} />
      </div>

      <form className="chat-form" onSubmit={submit}>
        <input className="hp" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} aria-hidden="true" />
        {cur.type === 'textarea' ? (
          <textarea ref={inputRef} rows={3} value={value} maxLength={cur.max} placeholder={cur.placeholder}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }} disabled={sending} />
        ) : (
          <input ref={inputRef} type={cur.type} value={value} maxLength={cur.max} placeholder={cur.placeholder}
            onChange={(e) => setValue(e.target.value)} disabled={sending} enterKeyHint="send" />
        )}
        <button className="btn btn-green" type="submit" disabled={sending || !value.trim()} aria-label="Send">➤</button>
        {mode === 'hire' && <button type="button" className="linklike small chat-cancel" onClick={() => { setMode('bot'); setError(''); botSay({ text: 'No problem. What else would you like to know?', chips: GREETING.chips }, 200); }}>cancel message</button>}
        {error && <p className="chat-error">{error}</p>}
      </form>
    </div>
  );
}
