import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  // '/' on Vercel, '/Portfolio/' on GitHub Pages (set by the workflow)
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify('v' + pkg.version) },
  build: { sourcemap: false },
});
