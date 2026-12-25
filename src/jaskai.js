// Connects the chat to JaskAi (github.com/Iam-Javed/voice-answers), which answers only from /profile.txt.
// If it fails for any reason, the caller falls back to the built-in answers in bot.js.
import { asset } from './config.js';

const URL_ = 'https://jaskai.vercel.app/api/';
const RATE = 16000;

export async function askJaskAi(messages, onText, signal) {
  const r = await fetch(URL_ + 'profile-ask', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'failed');
  const rd = r.body.getReader(), dec = new TextDecoder();
  let buf = '', text = '', done = false;
  for (;;) {
    const c = await rd.read();
    if (c.done) break;
    buf += dec.decode(c.value, { stream: true });
    for (let n; (n = buf.indexOf('\n')) >= 0; buf = buf.slice(n + 1)) {
      const m = JSON.parse(buf.slice(0, n));
      if (m.error) throw new Error(m.error);
      if (m.text) onText((text += m.text));
      if (m.done) done = true;
    }
  }
  if (!done || !text.trim()) throw new Error('incomplete');
  return text.trim();
}

function wav(blocks) {
  const n = blocks.length * 1600, b = new DataView(new ArrayBuffer(44 + n * 2));
  const str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, n * 2, true);
  let o = 44;
  for (const x of blocks) for (const v of x) { b.setInt16(o, Math.max(-1, Math.min(1, v)) * 32767, true); o += 2; }
  return b.buffer;
}

export const canListen = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);

// One tap: records until 2 s after the voice ends (28 s at most), then resolves with the text. stop() ends it early, cancel() drops it.
export function listen({ onLevel, onWriting }) {
  let finish, cancelled = false;
  const text = (async () => {
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
    catch { throw new Error('The microphone is blocked or missing. You can type your question instead.'); }
    let ac;
    const blocks = [], recent = [];
    let voiced = 0, quiet = 0, waited = 0, peak = 0;
    try {
      if (cancelled) return '';
      ac = new AudioContext({ sampleRate: RATE });
      await ac.audioWorklet.addModule(asset('tap.js'));
      const node = new AudioWorkletNode(ac, 'tap');
      ac.createMediaStreamSource(s).connect(node).connect(ac.destination);
      await ac.resume();
      await new Promise((ok) => {
        finish = ok;
        if (cancelled) ok();
        s.getAudioTracks()[0].onended = ok;
        node.port.onmessage = ({ data }) => {
          let e = 0;
          for (const v of data) e += v * v;
          const rms = Math.sqrt(e / data.length);
          recent.push(rms); if (recent.length > 40) recent.shift();
          peak = Math.max(rms, peak * 0.99);
          const voice = rms > Math.max(0.006, Math.min(...recent) * 2.5, peak * 0.22);
          onLevel?.(voice ? Math.min(1, rms * 9) : 0);
          blocks.push(data);
          if (voice) { voiced++; quiet = 0; } else quiet++;
          if (!voiced) { if (blocks.length > 5) blocks.shift(); if (++waited > 90) ok(); }
          else if (quiet >= 20 || blocks.length >= 280) ok();
        };
      });
    } finally { s.getTracks().forEach((t) => t.stop()); ac?.close(); }
    if (cancelled) return '';
    if (voiced < 3) throw new Error("I didn't hear anything. Tap the mic and try again.");
    onWriting?.();
    const keep = blocks.slice(0, Math.max(1, blocks.length - Math.max(0, quiet - 4)));
    const r = await fetch(URL_ + 'profile-hear', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: wav(keep) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 429 ? j.error : 'Voice is not available right now. You can type your question instead.');
    if (cancelled) return '';
    if (!j.text) throw new Error("I didn't catch any words. Please try again.");
    return j.text;
  })();
  return { text, stop: () => finish?.(), cancel: () => { cancelled = true; finish?.(); } };
}
