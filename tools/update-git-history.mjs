import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const run = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
const generatedAt = new Date().toISOString();
const activeBranch = run(['branch', '--show-current']);
const refs = run(['show-ref', '--heads', '--tags']).split('\n').filter(Boolean);
const commits = run(['log', '--all', '--date=iso-strict', '--format=%H%x1f%h%x1f%ad%x1f%an%x1f%ae%x1f%P%x1f%D%x1f%s', '--reverse'])
  .split('\n').filter(Boolean).map((line) => {
    const [hash, short, date, author, email, parents, decorations, subject] = line.split('\x1f');
    const stat = run(['show', '--format=', '--stat', '--no-renames', hash]);
    return { hash, short, date, author, email, parents, decorations, subject, stat };
  });

const lines = [
  '# Historique Git consolidé — Ganja Dynasty',
  '',
  `> Snapshot généré le ${generatedAt}. Branche active : \`${activeBranch}\`.`,
  '> Tous les commits accessibles par les références Git au moment de cette génération sont listés ci-dessous, dans l’ordre chronologique, avec leur SHA complet, parent(s), auteur, date, décorations et statistiques de fichiers.',
  '> `.git` demeure la source de vérité pour le graphe complet, les objets, les diffs et les reflogs. Ce fichier est un export texte consultable; le commit qui enregistre une mise à jour de ce fichier ne peut pas contenir son propre SHA dans son contenu, et apparaîtra dans la génération suivante.',
  '',
  `## Références Git (${refs.length})`,
  '',
  '```text',
  ...refs,
  '```',
  '',
  `## Commits (${commits.length}, chronologiques)`,
  '',
];

for (const commit of commits) {
  lines.push(`### ${commit.short} — ${commit.subject}`);
  lines.push('');
  lines.push(`- SHA : \`${commit.hash}\``);
  lines.push(`- Date : ${commit.date}`);
  lines.push(`- Auteur : ${commit.author} <${commit.email}>`);
  lines.push(`- Parent(s) : ${commit.parents || '(racine)'}`);
  if (commit.decorations) lines.push(`- Références : ${commit.decorations}`);
  lines.push('');
  if (commit.stat) {
    lines.push('```text');
    lines.push(commit.stat);
    lines.push('```');
    lines.push('');
  }
}

writeFileSync(resolve('GIT_HISTORY.md'), `${lines.join('\n')}\n`);
console.log(`GIT_HISTORY.md mis à jour : ${commits.length} commits, ${refs.length} références Git.`);
