// Writes public/profile.txt from src/data.js at build time: the only facts the JaskAi assistant may use.
import { writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['src/data.js'], bundle: true, write: false, format: 'esm', define: { 'import.meta.env': '{"BASE_URL":"/"}', __APP_VERSION__: '""' } });
const d = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const list = (a) => a.map((x) => '- ' + x).join('\n');

const text = `PROFILE of ${d.me.name}
Role: ${d.me.role}. Based in ${d.me.location}. About ${d.me.years.replace('~', '')} years of hands-on experience, since Feb 2024.
In his words: ${d.me.intro}
Availability: open to work. On-site, hybrid or remote roles, and freelance DevOps work. Notice period and pay: ask him directly.
Contact: leave a message in this chat. LinkedIn, GitHub and resume are linked on the site.

EXPERIENCE (newest first; the last one is education)
${d.experience.map((e) => `${e.title}, ${e.org}, ${e.place} (${e.when}). ${e.summary}\n${list(e.points)}`).join('\n')}

RESULTS
${list(d.metrics.map((m) => `${m.label}: ${m.value}${m.unit} ${m.note}`))}

SKILLS
${list(d.skills.map((g) => `${g.group}: ${g.items.map((i) => `${i.name} (${i.note.replace(/\.$/, '')})`).join('; ')}`))}

CERTIFICATIONS
${list(d.certs.map((c) => `${c.short} ${c.name} (${c.code}), ${c.when}`))}

PERSONAL PROJECTS (plus ${d.repos.length} public repos on GitHub)
${list(d.projects.map((p) => `${p.title}: ${p.what} Stack: ${p.stack.join(', ')}`))}
`;
writeFileSync('public/profile.txt', text);
console.log(`profile.txt: ${text.length} characters`);
