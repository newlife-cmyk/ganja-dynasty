const [major, minor] = process.versions.node.split('.').map(Number);
const ok = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22;
if (!ok) {
  console.error(`Node.js ${process.versions.node} détecté. Utilise Node.js 20.19+, 22.12+ ou une version majeure ultérieure (Node 26 LTS recommandé).`);
  process.exitCode = 1;
} else {
  const recommendation = major === 26 ? ' (branche LTS 26)' : major >= 26 ? ' (version majeure récente)' : '';
  console.log(`Environnement Node.js OK : ${process.versions.node}${recommendation}`);
}
