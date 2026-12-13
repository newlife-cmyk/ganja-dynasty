import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ignoredDirectories = new Set(['node_modules', '.git', 'dist', 'coverage', 'archive']);
const markdownFiles = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) walk(path.join(directory, entry.name));
      continue;
    }
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      markdownFiles.push(path.join(directory, entry.name));
    }
  }
}

function stripCodeFences(markdown) {
  return markdown.replace(/^\s{0,3}(```|~~~)[\s\S]*?^\s{0,3}\1[^\n]*$/gm, '');
}

function isExternal(destination) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(destination);
}

walk(root);
let checked = 0;
const broken = [];
const linkPattern = /!?\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))(?:\s+(["'])[^)]*\3)?\)/g;

for (const markdownFile of markdownFiles) {
  const content = stripCodeFences(fs.readFileSync(markdownFile, 'utf8'));
  for (const match of content.matchAll(linkPattern)) {
    let destination = (match[1] ?? match[2] ?? '').trim();
    if (!destination || destination.startsWith('#') || isExternal(destination)) continue;
    destination = destination.split(/[?#]/, 1)[0];
    if (!destination) continue;
    try { destination = decodeURIComponent(destination); } catch { /* keep literal path */ }
    const normalized = destination.replaceAll('\\', path.sep);
    const target = path.resolve(path.dirname(markdownFile), normalized);
    const rootRelative = path.resolve(root, normalized.replace(/^[/\\]+/, ''));
    const candidate = normalized.startsWith('/') ? rootRelative : target;
    checked += 1;
    if (!fs.existsSync(candidate)) {
      broken.push({ file: path.relative(root, markdownFile), destination });
    }
  }
}

if (broken.length) {
  console.error(`Markdown link validation failed: ${broken.length} broken of ${checked} local links in ${markdownFiles.length} files.`);
  for (const item of broken) console.error(`- ${item.file} -> ${item.destination}`);
  process.exitCode = 1;
} else {
  console.log(`Markdown links valid: ${checked} local links across ${markdownFiles.length} Markdown files; 0 broken.`);
}
