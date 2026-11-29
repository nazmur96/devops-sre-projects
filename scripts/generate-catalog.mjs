import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'docs/PROJECT-GUIDE.md'), 'utf8');
const progress = JSON.parse(readFileSync(resolve(root, 'catalog/progress.json'), 'utf8'));
const base = 'https://github.com/nazmur96/devops-sre-projects/blob/main/';
const tracks = [
  ['F', 'Foundations'],
  ['VM', 'Linux servers & EC2'],
  ['K8S', 'Kubernetes & EKS'],
  ['SL', 'Managed containers & serverless'],
  ['OPS', 'Operations'],
];
const projects = [...source.matchAll(/^#### ((?:F|VM|K8S|SL|OPS)-\d+)\. (.+)$/gm)].map(([, id, raw]) => {
  const marker = raw.match(/(🏠|☁️|🔀)\s*$/u)?.[1];
  if (!marker) throw new Error(`Missing environment: ${id}`);
  return { id, title: raw.replace(/\s*(🏠|☁️|🔀)\s*$/u, ''), environment: { '🏠': 'Local', '☁️': 'AWS', '🔀': 'Either' }[marker] };
});
const ids = new Set(projects.map(p => p.id));
if (!projects.length || ids.size !== projects.length) throw new Error('Empty catalog or duplicate IDs');
for (const [id, entry] of Object.entries(progress)) {
  if (!ids.has(id) || !existsSync(resolve(root, entry.guide))) throw new Error(`Invalid guide mapping: ${id}`);
  if (!['Available', 'In progress'].includes(entry.status)) throw new Error(`Invalid status: ${id}`);
}
const available = Object.values(progress).filter(p => p.status === 'Available').length;
const inProgress = Object.values(progress).filter(p => p.status === 'In progress').length;
const upcoming = projects.length - Object.keys(progress).length;
const lines = [
  '# DevOps / SRE Project Catalog', '',
  `**${projects.length} mini projects · ${available} available lab write-ups · ${inProgress} in progress · ${upcoming} coming soon**`, '',
  'Learn one idea, build the smallest useful system, deliberately break it, then prove recovery and clean up.', '',
  `[Start here](${base}README.md) · [Full Learn / Build / Prove guide](${base}docs/PROJECT-GUIDE.md) · [Numbering map](${base}docs/CATALOG-NUMBERING.md)`, '',
  '**Available** means an existing lab write-up with recorded build/proof evidence. **In progress** links to a partial implementation. **Coming soon** means the implementation and write-up are not yet published here; the learning objective is already in the full guide. These are historical lab records, not currently running infrastructure.', '',
  'Local = local option; AWS = billable cloud exercise; Either = local or cloud. Review each lab’s cost and cleanup before deployment. A budget is an alert, not a spending cap.', '',
];
for (const [prefix, label] of tracks) {
  const rows = projects.filter(p => p.id.startsWith(prefix + '-'));
  lines.push(`## ${label}`, '', `**${rows.length} projects**`, '', '| ID | Project | Environment | Status |', '| :--- | :--- | :--- | :--- |');
  for (const p of rows) {
    const entry = progress[p.id];
    const title = p.title.replaceAll('|', '\\|');
    lines.push(`| **${p.id}** | ${entry ? `[${title}](${base}${entry.guide})` : title} | ${p.environment} | ${entry?.status || 'Coming soon'} |`);
  }
  lines.push('');
}
lines.push('## Existing lab evidence', '');
for (const p of projects.filter(p => progress[p.id])) {
  const e = progress[p.id];
  lines.push(`- **[${p.id} — ${p.title}](${base}${e.guide}):** ${e.evidence}`);
}
lines.push('', '## Maintaining this index', '',
  'The project titles and IDs come from `docs/PROJECT-GUIDE.md`; published lab links and evidence come from `catalog/progress.json`. Run `node scripts/generate-catalog.mjs` inside the development environment after updating either. Keep IDs stable when adding projects.', '',
  'Existing implementation folders retain their original names so links, Terraform roots and cleanup scopes remain intact. The numbering map explains their current catalog IDs.', '');
writeFileSync(resolve(root, 'CATALOG.md'), lines.join('\n'));
console.log(`Generated ${projects.length} projects: ${available} available, ${inProgress} in progress, ${upcoming} coming soon.`);
