import React from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.jsx';
import Stats from './components/Stats.jsx';
import { TARGET } from './config.js';
import './styles.css';

// '/stats' on Vercel, '/Portfolio/stats' on GitHub Pages (served by 404.html)
const isStats = /\/stats\/?$/.test(location.pathname);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isStats ? <Stats /> : <App />}
    {TARGET === 'vercel' && <Analytics />}
  </React.StrictMode>
);
