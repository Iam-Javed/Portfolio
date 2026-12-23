import { track as vercelTrack } from '@vercel/analytics';
import { API, TARGET } from './config.js';

// Sends every click to two places:
// 1. Vercel Web Analytics (shows up in the Vercel dashboard)
// 2. my own /api/track endpoint, so I can see clicks on /stats on any plan
// a random id per browser tab session (no cookies, nothing personal), so a
// "visit" can be counted once even if someone clicks around a lot
function sessionId() {
  try {
    let s = sessionStorage.getItem('sid');
    if (!s) {
      s = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('sid', s);
    }
    return s;
  } catch {
    return '';
  }
}

export function track(event, data = {}) {
  data = { ...data, s: sessionId() };
  try {
    if (TARGET === 'vercel') vercelTrack(event, data);
  } catch {
    /* analytics should never break the page */
  }
  try {
    const body = JSON.stringify({ event, data, path: location.pathname, ref: document.referrer || '' });
    // text/plain keeps this a "simple" request, so it also works cross-origin from GitHub Pages
    const url = `${API}/api/track`;
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }));
    } else {
      fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'cors' });
    }
  } catch {
    /* ignore */
  }
}
