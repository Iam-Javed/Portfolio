// Built-in answers: matches the question to a topic and answers from data.js. Used for the menu buttons,
// for hire/pay/availability questions, and whenever JaskAi (see jaskai.js) is not reachable.
import { me, experience, skills, projects, certs, repos, metrics } from './data.js';

const allSkills = skills.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9+#. ]/g, ' ');
const has = (q, words) => words.some((w) => new RegExp(`(^|\\s)${w}`, 'i').test(q));

// extra names people type for a tool
const ALIAS = { k8s: 'Kubernetes', eks: 'Kubernetes', kube: 'Kubernetes', gha: 'GitHub Actions', actions: 'GitHub Actions', argo: 'Argo CD', tf: 'Terraform', iac: 'Terraform', amazon: 'AWS', ec2: 'AWS', s3: 'AWS', shell: 'Bash', scripting: 'Bash', monitoring: 'Prometheus', observability: 'Grafana', loki: 'Loki' };

export const MENU = [
  { label: '👔 Experience', q: 'experience' },
  { label: '🛠 Skills', q: 'skills' },
  { label: '🚀 Projects', q: 'projects' },
  { label: '🏅 Certifications', q: 'certifications' },
  { label: '📅 Availability', q: 'availability' },
  { label: '✉️ Message Javed', action: 'hire' },
];

export const GREETING = {
  text: `Hi! I'm JaskAi.\nAsk me about Javed's experience, skills or projects. Tap the mic to speak, or type, like "Has he used Terraform in production?"`,
  chips: MENU,
};

function findTool(q) {
  for (const [a, name] of Object.entries(ALIAS)) if (has(q, [a])) return allSkills.find((s) => s.name === name);
  return allSkills
    .filter((s) => q.includes(s.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)[0];
}

// "at Tech Mahindra" in the question: answer for that employer only, never a general yes
function employerAnswer(q, s) {
  const named = experience.filter((e) => q.includes(e.org.toLowerCase().split(' ').slice(0, 2).join(' ')) || (e.org.startsWith('Planys') && q.includes('planys')));
  if (!named.length || !s.logo) return null;
  const org = named[0].org, used = named.some((e) => e.tools?.includes(s.logo));
  const others = [...new Set(experience.filter((e) => e.tools?.includes(s.logo)).map((e) => e.org))].filter((o) => o !== org);
  const text = used ? `Yes, his profile lists ${s.name} at ${org}.` : `His profile does not list ${s.name} at ${org}.${others.length ? ` It lists it at ${others.join(' and ')}.` : ''} Leave him a message to confirm the details.`;
  return { intent: 'tool', text, chips: [{ label: '⎇ Open career', action: 'tab:experience' }, { label: '✉️ Message Javed', action: 'hire' }] };
}

function toolAnswer(s) {
  const k = (v) => v.toLowerCase().replace(/[^a-z]/g, '');
  const usedIn = projects.filter((p) => p.stack.some((t) => k(t).includes(k(s.name)) || k(s.name).includes(k(t))));
  const atWork = experience.filter((e) => s.logo && e.tools?.includes(s.logo));
  let text = `Yes, ${s.name} (${s.group}). ${s.note}`;
  if (atWork.length) text += `\n\nUsed at work: ${atWork.map((e) => `${e.org} (${e.title})`).join(', ')}.`;
  if (usedIn.length) text += `\nProjects: ${usedIn.map((p) => p.title).join(' · ')}.`;
  return { intent: 'tool', text, chips: [{ label: '🚀 See projects', action: 'tab:projects' }, { label: '🛠 All skills', q: 'skills' }, { label: '✉️ Message Javed', action: 'hire' }] };
}

export function answer(raw) {
  const q = norm(raw).trim();
  if (!q) return null;
  const him = /\b(he|his|him|javed|you|your)\b/.test(q); // everyday words count only when the question is about Javed

  if (/^(hi|hello|hey|help|menu)( there| javed)?$/.test(q.replace(/[. ]+$/, ''))) return { intent: 'greet', ...GREETING };

  if (has(q, ['hire', 'contact', 'email', 'mail', 'message', 'reach', 'call', 'phone', 'interview', 'talk', 'connect']))
    return { intent: 'contact', text: 'Sure. I\'ll take a short message and email it to Javed. He replies within 24 hours.', action: 'hire' };

  if (has(q, ['salary', 'ctc', 'package', 'pay', 'rate', 'expect', 'compensation', 'lpa', 'budget', 'cost', 'charge']))
    return { intent: 'salary', text: 'Javed prefers to discuss pay directly, based on the role. Leave a message and he\'ll get back to you.', chips: [{ label: '✉️ Message Javed', action: 'hire' }] };

  if (has(q, ['notice', 'available', 'availability', 'join', 'start', 'relocat', 'remote', 'hybrid', 'onsite', 'on site', 'location', ...(him ? ['where'] : []), 'based', 'freelanc', 'open to', 'looking']))
    return { intent: 'availability', text: `● Open to work.\n📍 Based in ${me.location}. Open to on-site, hybrid or remote roles, and to freelance DevOps work.\nFor notice period and start date, message him and he'll confirm.`, chips: [{ label: '✉️ Message Javed', action: 'hire' }, { label: '📄 Resume', action: 'resume' }] };

  if (has(q, ['resume', 'cv', 'pdf', 'download']))
    return { intent: 'resume', text: 'Here is his resume.', chips: [{ label: '📄 Open resume', action: 'resume' }] };

  if (has(q, ['cert', 'aws certified', 'certified', 'exam', 'saa', 'gh-200', 'az-900']))
    return { intent: 'certs', text: 'Certifications:\n' + certs.map((c) => `• ${c.short} ${c.name} (${c.code}), ${c.when}`).join('\n'), chips: [{ label: '🛠 Skills', q: 'skills' }, { label: '🚀 Projects', q: 'projects' }] };

  if (has(q, ['educat', 'degree', 'college', 'study', 'studied', 'btech', 'b.tech', 'graduat', 'universit', 'cgpa']))
    { const e = experience[experience.length - 1]; return { intent: 'education', text: `${e.title}, ${e.org} (${e.when}). ${e.summary}`, chips: MENU.slice(0, 3) }; }

  const tool = findTool(q);
  if (tool) return employerAnswer(q, tool) || toolAnswer(tool);

  if (has(q, ['year', 'how long', 'how much experience', 'senior', 'fresher']))
    return { intent: 'years', text: `About ${me.years.replace('~', '')} years of hands-on DevOps / SRE work, since Feb 2024. Promoted from Associate Software Engineer to SRE within 12 months at Tech Mahindra.`, chips: [{ label: '👔 Full experience', q: 'experience' }] };

  if (has(q, ['planys', ...(him ? ['current', 'now', 'present', 'today'] : [])]))
    { const e = experience[0]; return { intent: 'current', text: `Now: ${e.title} at ${e.org}, ${e.place} (${e.when}).\n` + e.points.map((p) => '• ' + p).join('\n'), chips: [{ label: '👔 Earlier roles', q: 'experience' }] }; }

  if (has(q, ['experience', 'work', 'job', 'career', 'company', 'companies', 'role', 'tech mahindra', 'sre', 'previous', 'background', ...(him ? ['about', 'who', 'past'] : [])]))
    return { intent: 'experience', text: experience.slice(0, 3).map((e) => `• ${e.title}, ${e.org} (${e.when})\n  ${e.summary}`).join('\n\n') + '\n\nImpact: ' + metrics.map((m) => (m.value ? `−${m.value}% ${m.label.toLowerCase()}` : `${m.value} ${m.label.toLowerCase()}`)).join(' · '), chips: [{ label: '⎇ Open career', action: 'tab:experience' }, { label: '🛠 Skills', q: 'skills' }, { label: '✉️ Message Javed', action: 'hire' }] };

  if (has(q, ['project', 'portfolio', 'github', 'repo', 'built', 'build', 'demo', 'work sample']))
    return { intent: 'projects', text: 'Featured projects:\n' + projects.map((p) => `• ${p.title}: ${p.stack.slice(0, 3).join(', ')}`).join('\n') + `\n\nPlus ${repos.length} public repos on GitHub.`, chips: [{ label: '🚀 Open projects', action: 'tab:projects' }, { label: '🐙 GitHub', action: 'github' }] };

  if (has(q, ['skill', 'stack', 'tool', 'tech', 'know', 'expert', 'good at', 'devops', 'cloud', 'ci', 'cd', 'pipeline']))
    return { intent: 'skills', text: skills.map((g) => `• ${g.group}: ${g.items.map((i) => i.name).join(', ')}`).join('\n') + '\n\nAsk about any tool, like "Terraform" or "Argo CD".', chips: [{ label: '✦ Open skills', action: 'tab:skills' }, { label: '🚀 Projects', q: 'projects' }] };

  return { intent: 'unknown', text: "Here I only answer questions about Javed and his work. Try one of these, or send him the question directly.", chips: MENU };
}
