// Build-time settings, so the same code runs on Vercel and on GitHub Pages.
//
//   Vercel:        site at /,          API at /api          (same origin)
//   GitHub Pages:  site at /Portfolio/, API on Vercel        (cross-origin, CORS allowed)
//
// Set by the GitHub Actions workflow: VITE_BASE, VITE_API_BASE, VITE_TARGET, VITE_APP_VERSION.

export const API = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
export const TARGET = import.meta.env.VITE_TARGET || 'vercel';
export const VERSION = import.meta.env.VITE_APP_VERSION || __APP_VERSION__;

// '/img/x.webp' → '/Portfolio/img/x.webp' on Pages, unchanged on Vercel
export const asset = (p) => import.meta.env.BASE_URL + String(p).replace(/^\//, '');
