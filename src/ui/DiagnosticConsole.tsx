import { useEffect, useState } from 'react';
import {
  clearDiagnosticRecords,
  downloadDiagnosticReport,
  readDiagnosticRecords,
  subscribeDiagnosticRecords,
  type DiagnosticRecord,
} from '../systems/diagnostics/gameDiagnostics';

const LEVEL_LABEL: Record<DiagnosticRecord['level'], string> = {
  debug: 'DEBUG', info: 'INFO', warn: 'WARN', error: 'ERREUR',
};

export function DiagnosticConsole({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [records, setRecords] = useState<readonly DiagnosticRecord[]>(readDiagnosticRecords());
  const [filter, setFilter] = useState<'all' | 'error' | 'warn'>('all');

  useEffect(() => subscribeDiagnosticRecords(setRecords), []);
  if (!open) return null;
  const visible = records.filter(record => filter === 'all' || record.level === filter || (filter === 'warn' && record.level === 'error')).slice(-160).reverse();
  const errors = records.filter(record => record.level === 'error').length;
  const warnings = records.filter(record => record.level === 'warn').length;

  return <section className="diagnostic-console" role="dialog" aria-modal="false" aria-label="Console de diagnostic Ganja Dynasty">
    <header className="diagnostic-console-header">
      <div><small>GANJA DYNASTY · OUTILS DÉVELOPPEUR</small><strong>Journal moteur</strong></div>
      <button type="button" aria-label="Fermer le journal" onClick={onClose}>×</button>
    </header>
    <div className="diagnostic-console-summary">
      <span>{records.length} événements</span><b className="diagnostic-error-count">{errors} erreurs</b><b className="diagnostic-warn-count">{warnings} alertes</b>
    </div>
    <nav className="diagnostic-console-filters" aria-label="Filtrer le journal">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>TOUT</button>
      <button type="button" aria-pressed={filter === 'error'} onClick={() => setFilter('error')}>ERREURS</button>
      <button type="button" aria-pressed={filter === 'warn'} onClick={() => setFilter('warn')}>ALERTES</button>
    </nav>
    <div className="diagnostic-console-list">
      {visible.length ? visible.map(record => <article className={`diagnostic-record level-${record.level}`} key={record.id}>
        <div><b>{LEVEL_LABEL[record.level]}</b><time>{new Date(record.timestamp).toLocaleTimeString()}</time><small>{record.scope} · {record.event}</small></div>
        <p>{record.message}</p>
        {record.details !== undefined && <details><summary>Détails techniques</summary><pre>{JSON.stringify(record.details, null, 2)}</pre></details>}
      </article>) : <p className="diagnostic-empty">Aucun événement dans ce filtre.</p>}
    </div>
    <footer className="diagnostic-console-actions">
      <button type="button" onClick={downloadDiagnosticReport}>EXPORTER JSON</button>
      <button type="button" onClick={() => { clearDiagnosticRecords(); }}>VIDER</button>
      <button type="button" onClick={onClose}>FERMER</button>
    </footer>
    <small className="diagnostic-local-note">Journal conservé localement dans ce navigateur. Aucun envoi réseau automatique.</small>
  </section>;
}
