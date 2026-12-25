# Changelog

## v3.5.1
- Built-in answers (used when the AI is off) follow the same rules: only Javed, and never a skill under an employer that does not list it

## v3.5.0
- The assistant is called JaskAi everywhere on the site
- JaskAi speaks only about this portfolio: other topics, private details and questions about its own inside get a fixed reply
- Contact emails, click logging and the daily 8 pm report are unchanged

## v3.4.0
- The assistant is now JaskAi: recruiters can ask by voice or text and get answers from my published profile
- `profile.txt` is generated from `src/data.js` at build time and is the only source JaskAi may use
- The built-in answers stay for menu topics and as a fallback when the AI is not reachable
- Fixed: "I want to hire him" was answered with a greeting
- Security headers now allow the microphone and the JaskAi API

## v3.3.1
- First GitHub Pages deploy from the Actions workflow (replaces the old branch-based Pages build)

## v3.3.0
- Professional home page: Argo CD–style status tiles, Grafana-style impact, featured projects, toolkit
- "Ask Javed" assistant that answers from resume data and hands off to the Hire-me chat
- Phone layout fixes (no horizontal overflow, iOS-style bottom tab bar, full-screen chat)
- Release-orbit view moved to Skills (live GitHub release data)
- GitHub Pages mirror deployed from version tags, GitHub Release per tag, version in footer
- CORS allow-list on the Vercel API for the Pages origin
- CI builds both targets on every push and pull request

## v3.2.0
- Solar-system skills view, smooth scroll-reveal, responsive layout

## v3.1.0
- Visitor/click tracking, private /stats page, daily 8 PM IST report, Hire-me chat with email

## v3.0.0
- Rebuilt in React + Vite on Vercel
