import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const skillsDir = path.join(root, 'skills');
const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors = [];
const checked = [];

function fail(file, message) {
  errors.push(`${path.relative(root, file)}: ${message}`);
}

if (!fs.existsSync(skillsDir)) {
  console.error('Dossier skills/ introuvable.');
  process.exit(1);
}

for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const skillName = entry.name;
  const skillDir = path.join(skillsDir, skillName);
  const skillFile = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) continue; // Flat Markdown files are preserved legacy references.

  const content = fs.readFileSync(skillFile, 'utf8');
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!frontmatter) {
    fail(skillFile, 'frontmatter YAML manquant ou mal fermé.');
    continue;
  }

  const meta = frontmatter[1];
  const name = meta.match(/^name:\s*([^\r\n]+)$/m)?.[1]?.trim();
  let description = meta.match(/^description:\s*(.+)$/m)?.[1]?.trim();
  if (description?.startsWith('"') && description.endsWith('"')) {
    description = description.slice(1, -1).replace(/\\"/g, '"');
  }

  if (!name) fail(skillFile, 'champ `name` absent.');
  else {
    if (!namePattern.test(name)) fail(skillFile, `nom invalide: ${name}`);
    if (name.length > 64) fail(skillFile, '`name` dépasse 64 caractères.');
    if (name !== skillName) fail(skillFile, `name (${name}) différent du dossier (${skillName}).`);
  }

  if (!description || description.length === 0) fail(skillFile, '`description` absente ou vide.');
  else if (description.length > 1024) fail(skillFile, '`description` dépasse 1024 caractères.');

  const body = content.slice(frontmatter[0].length);
  const markdownLinks = [...body.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)];
  for (const match of markdownLinks) {
    const rawTarget = match[1].trim();
    if (!rawTarget || rawTarget.startsWith('#') || /^[a-z]+:\/\//i.test(rawTarget) || rawTarget.startsWith('mailto:')) continue;
    const withoutFragment = rawTarget.split('#')[0].split('?')[0];
    if (!withoutFragment) continue;
    const resolved = path.resolve(skillDir, decodeURIComponent(withoutFragment));
    if (!resolved.startsWith(root + path.sep) && resolved !== root) {
      fail(skillFile, `lien sortant du dépôt: ${rawTarget}`);
    } else if (!fs.existsSync(resolved)) {
      fail(skillFile, `lien local introuvable: ${rawTarget}`);
    }
  }

  checked.push(skillName);
}

if (checked.length === 0) errors.push('Aucun dossier de skill contenant SKILL.md trouvé.');

const registryPath = path.join(skillsDir, 'README.md');
const registry = fs.existsSync(registryPath) ? fs.readFileSync(registryPath, 'utf8') : '';
for (const name of checked) {
  if (!registry.includes(`${name}/SKILL.md`)) {
    fail(registryPath, `le skill ${name} n'est pas référencé dans l'index.`);
  }
}

if (errors.length > 0) {
  console.error(`Validation des Agent Skills: ${errors.length} erreur(s).`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Agent Skills validés: ${checked.length} SKILL.md; noms, frontmatter, longueurs et liens locaux corrects.`);
console.log(`Skills: ${checked.join(', ')}`);
