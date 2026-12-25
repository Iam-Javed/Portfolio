# Portfolio · Javed Basha (DevOps Engineer)

[![ci](https://github.com/Iam-Javed/Portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/Iam-Javed/Portfolio/actions/workflows/ci.yml)
[![release-pages](https://github.com/Iam-Javed/Portfolio/actions/workflows/release-pages.yml/badge.svg)](https://github.com/Iam-Javed/Portfolio/actions/workflows/release-pages.yml)
[![release](https://img.shields.io/github/v/release/Iam-Javed/Portfolio?sort=semver)](https://github.com/Iam-Javed/Portfolio/releases)

| | URL |
|---|---|
| Production (Vercel) | https://javed-devops.vercel.app |
| Versioned mirror (GitHub Pages) | https://iam-javed.github.io/Portfolio/ |

A DevOps-styled portfolio: Argo CD–style status tiles, Grafana-style impact panels, a k9s-style project table,
a GitHub Actions–style pipeline demo, a working terminal, and JaskAi, which answers questions about me by voice or text and about nothing else.

## Architecture

```
                 ┌──────────────────────────────┐
  browser ──────▶│ Vercel  (javed-devops)       │  React + Vite static site
                 │  /api/track    click logging │──▶ Vercel Blob (events, messages)
                 │  /api/contact  Hire-me chat  │──▶ Resend (email to me)
                 │  /api/stats    private stats │
                 │  /api/releases GitHub data   │──▶ GitHub API (6 h edge cache)
                 │  cron 20:00 IST daily report │──▶ Resend
                 └──────────────▲───────────────┘
                                │ CORS (only iam-javed.github.io)
  browser ──────▶ GitHub Pages ─┘  same build, VITE_API_BASE points at Vercel
```

- **Stack:** React 18, Vite 5, Vercel Functions (Node), Vercel Blob, Resend, GitHub Actions, GitHub Pages
- **Security:** strict CSP, HSTS, no inline scripts, honeypot + rate limit on the contact form, hashed IPs, CORS allow-list, stats behind a token
- **Same code, two targets:** `src/config.js` reads `VITE_BASE`, `VITE_API_BASE`, `VITE_TARGET`, `VITE_APP_VERSION` at build time

## Releases (semantic version tags)

Every `vX.Y.Z` tag builds the site, deploys it to GitHub Pages and publishes a GitHub Release.
The version is shown in the site footer and at `/Portfolio/version.json`.

```bash
npm version 3.5.0 --no-git-tag-version      # bump package.json
git commit -am "release v3.5.0"
git tag -a v3.5.0 -m "v3.5.0"
git push origin main v3.5.0                 # → release-pages workflow
```

The workflow refuses to deploy if the tag does not match `package.json`. To redeploy an old version,
run **Actions → release-pages → Run workflow** with that tag.

## Local development

```bash
npm ci
npm run dev                                  # http://localhost:5173
# build exactly like GitHub Pages does:
VITE_BASE=/Portfolio/ VITE_TARGET=pages VITE_API_BASE=https://javed-devops.vercel.app npm run build
```

## Environment variables (Vercel)

| Name | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store (added automatically) |
| `STATS_TOKEN` | password for `/stats` |
| `CRON_SECRET` | protects the daily report cron |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL` | email delivery |
| `EXTRA_ORIGINS` | optional extra CORS origins, comma separated |
