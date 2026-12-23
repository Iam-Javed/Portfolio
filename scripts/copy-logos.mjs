// Copies the skill logos I use from the devicon package into public/logos at build time,
// so the site serves them itself (no third-party CDN, works with a strict CSP).
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

const names = [
  'amazonwebservices', 'azure', 'azuredevops', 'kubernetes', 'docker', 'terraform', 'ansible',
  'jenkins', 'githubactions', 'github', 'git', 'argocd', 'helm', 'prometheus', 'grafana',
  'python', 'bash', 'linux', 'ubuntu', 'centos', 'sonarqube', 'bitbucket', 'jaegertracing',
  'grafanaloki', 'flask', 'java', 'kotlin', 'html5', 'css3', 'javascript', 'typescript',
  'nodejs', 'c', 'react', 'nginx',
];

mkdirSync('public/logos', { recursive: true });
let n = 0;
for (const name of names) {
  for (const v of ['original', 'plain']) {
    const src = `node_modules/devicon/icons/${name}/${name}-${v}.svg`;
    if (existsSync(src)) { copyFileSync(src, `public/logos/${name}.svg`); n++; break; }
  }
}
console.log(`copied ${n}/${names.length} logos`);
