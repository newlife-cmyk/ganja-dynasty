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

// The user-provided pack is retained byte-for-byte and fused through an explicit map.
const sourceRoot = path.join(root, 'references', 'skills-rpg-ganja-cbd');
const manifestPath = path.join(sourceRoot, '01_MANIFEST.json');
const fusionPath = path.join(skillsDir, 'SOURCE_SKILL_FUSION.json');
const routingPath = path.join(skillsDir, 'TASK_ROUTING.json');
const activePath = path.join(skillsDir, 'ACTIVE_TASK.json');
for (const required of [manifestPath, fusionPath, routingPath, activePath]) {
  if (!fs.existsSync(required)) fail(required, 'fichier de registre requis absent.');
}
if ([manifestPath, fusionPath, routingPath, activePath].every(file => fs.existsSync(file))) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const fusion = JSON.parse(fs.readFileSync(fusionPath, 'utf8'));
    const routing = JSON.parse(fs.readFileSync(routingPath, 'utf8'));
    const active = JSON.parse(fs.readFileSync(activePath, 'utf8'));
    const sourceNames = new Set((manifest.skills ?? []).map(item => item.name));
    const fusionNames = new Set((fusion.entries ?? []).map(item => item.sourceSkill));
    if (manifest.skill_count !== 60 || sourceNames.size !== 60) fail(manifestPath, 'le pack source doit contenir exactement 60 skills déclarés distincts.');
    if (fusion.sourceSkillCount !== 60 || fusion.entries?.length !== 60 || fusionNames.size !== 60) {
      fail(fusionPath, 'la carte de fusion doit couvrir exactement les 60 skills source sans doublon.');
    }
    for (const name of sourceNames) if (!fusionNames.has(name)) fail(fusionPath, `skill source non fusionné: ${name}`);
    for (const entry of fusion.entries ?? []) {
      for (const target of entry.canonicalSkills ?? []) {
        if (!checked.includes(target)) fail(fusionPath, `${entry.sourceSkill}: skill canonique cible absent: ${target}`);
      }
      for (const property of ['skillPath', 'referencesPath']) {
        const file = path.resolve(root, entry[property] ?? '');
        if (!file.startsWith(sourceRoot + path.sep) || !fs.existsSync(file)) fail(fusionPath, `${entry.sourceSkill}: ${property} invalide ou absent.`);
      }
      const examplePath = path.resolve(root, entry.examplesPath ?? '');
      if (!examplePath.startsWith(sourceRoot + path.sep) || !fs.existsSync(examplePath)
          || !fs.readdirSync(examplePath).some(file => file.endsWith('.md'))) {
        fail(fusionPath, `${entry.sourceSkill}: exemple minimal absent.`);
      }
    }
    const route = routing.routes?.[active.taskId];
    if (!route) fail(activePath, `profil actif inconnu: ${active.taskId}`);
    else {
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      if (!same(active.selectedCanonicalSkills, route.canonicalSkills)) fail(activePath, 'skills canoniques sélectionnés différents du profil actif.');
      if (!same(active.selectedSourceModules, route.sourceModules)) fail(activePath, 'modules source sélectionnés différents du profil actif.');
      if (!same(active.loadedCanonicalSkills, route.canonicalSkills)) fail(activePath, 'skills canoniques non marqués lus ; charger tous les skills du profil.');
      if (!same(active.loadedSourceModules, route.sourceModules)) fail(activePath, 'modules source non marqués lus ; charger SKILL.md, références et exemples.');
      for (const name of route.canonicalSkills ?? []) if (!checked.includes(name)) fail(activePath, `skill requis absent: ${name}`);
      for (const name of route.sourceModules ?? []) if (!sourceNames.has(name)) fail(activePath, `module source requis absent: ${name}`);
    }
    if (!fs.existsSync(path.join(root, 'AGENTS.md'))
        || /au plus un skill métier|au maximum un skill métier/i.test(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'))) {
      fail(path.join(root, 'AGENTS.md'), 'ancienne règle limitant artificiellement à un seul skill métier encore présente.');
    }
  } catch (error) {
    fail(fusionPath, `JSON invalide ou vérification impossible: ${error.message}`);
  }
}

if (errors.length > 0) {
  console.error(`Validation des Agent Skills: ${errors.length} erreur(s).`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Agent Skills validés: ${checked.length} canoniques; pack 60/60 fusionné; profil actif et reçu de lecture complets.`);
console.log(`Skills: ${checked.join(', ')}`);
