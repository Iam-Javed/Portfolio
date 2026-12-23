// Latest release of each tool in my "solar system", straight from GitHub.
// Cached at Vercel's edge for 6 hours, so GitHub gets ~4 calls a day per tool.
// Optional: set GITHUB_TOKEN to raise GitHub's rate limit.

const REPOS = {
  kubernetes: 'kubernetes/kubernetes',
  terraform: 'hashicorp/terraform',
  docker: 'moby/moby',
  helm: 'helm/helm',
  argocd: 'argoproj/argo-cd',
  prometheus: 'prometheus/prometheus',
  grafana: 'grafana/grafana',
  grafanaloki: 'grafana/loki',
  jaegertracing: 'jaegertracing/jaeger',
  ansible: 'ansible/ansible',
  jenkins: 'jenkinsci/jenkins',
  githubactions: 'actions/runner',
  azure: 'Azure/azure-cli',
  sonarqube: 'SonarSource/sonarqube',
  trivy: 'aquasecurity/trivy',
  kops: 'kubernetes/kops',
  alertmanager: 'prometheus/alertmanager',
  github: 'cli/cli',
};

async function latest(repo) {
  const headers = { 'User-Agent': 'javed-portfolio', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers });
  if (r.status === 404) {
    r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=1`, { headers });
    if (!r.ok) return null;
    const [rel] = await r.json();
    return rel ? { version: rel.tag_name, date: rel.published_at } : null;
  }
  if (!r.ok) return null;
  const rel = await r.json();
  return { version: rel.tag_name, date: rel.published_at };
}

export default async function handler(req, res) {
  // public, cacheable data: any origin may read it (keeps the edge cache simple)
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const entries = await Promise.all(
    Object.entries(REPOS).map(async ([key, repo]) => {
      try { return [key, { repo, ...(await latest(repo)) }]; } catch { return [key, { repo }]; }
    })
  );
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json({ fetchedAt: new Date().toISOString(), releases: Object.fromEntries(entries) });
}
