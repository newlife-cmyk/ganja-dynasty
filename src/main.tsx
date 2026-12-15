import * as React from 'react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/styles.css';
import { GAME_VERSION } from './version';
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Élément #root introuvable.');
const root = createRoot(rootElement);

let diagnostics: typeof import('./systems/diagnostics/gameDiagnostics') | null = null;

class ApplicationErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GANJA DYNASTY] Erreur de démarrage de l’application.', error, info.componentStack);
    diagnostics?.logException(error, 'react', 'application.boundary.crash', { componentStack: info.componentStack });
  }

  render() {
    if (this.state.error) {
      return <main className="application-crash" role="alert">
        <strong>GANJA DYNASTY n’a pas pu démarrer</strong>
        <p>Une erreur JavaScript a interrompu l’interface. Copie ce message pour le diagnostic :</p>
        <code>{this.state.error.message}</code>
        <button onClick={() => diagnostics?.downloadDiagnosticReport()}>EXPORTER LE DIAGNOSTIC</button>
        <button onClick={() => window.location.reload()}>RECHARGER LE JEU</button>
      </main>;
    }
    return this.props.children;
  }
}

function renderApplication(element: ReactNode) {
  root.render(
    <React.StrictMode>
      <ApplicationErrorBoundary>{element}</ApplicationErrorBoundary>
    </React.StrictMode>,
  );
}

function renderBootMessage(message: string) {
  root.render(
    <main className="renderer-route-boot" role="status" aria-live="polite">
      <span>GANJA DYNASTY</span>
      <strong>{message}</strong>
      <i aria-hidden="true" />
    </main>,
  );
}

async function boot() {
  const requestedRenderer = new URLSearchParams(window.location.search).get('renderer');
  const useLegacyThreeRollback = requestedRenderer === 'three-legacy';
  try {
    if (!useLegacyThreeRollback) {
      // Keep the migration laboratory genuinely isolated: do not download the
      // legacy R3F/Three/Rapier scene graph for a PlayCanvas-only render test.
      renderBootMessage('Initialisation du laboratoire graphique…');
      diagnostics = await import('./systems/diagnostics/gameDiagnostics');
      diagnostics.initializeGameDiagnostics(GAME_VERSION);
      const { PlayCanvasMigrationPreview } = await import('./engine/playcanvas/PlayCanvasMigrationPreview');
      renderApplication(<PlayCanvasMigrationPreview />);
      return;
    }

    renderBootMessage('Préparation du monde vivant…');
    diagnostics = await import('./systems/diagnostics/gameDiagnostics');
    diagnostics.initializeGameDiagnostics(GAME_VERSION);
    const [three, startup, appModule] = await Promise.all([
      import('three'),
      import('./systems/assets/startupPreloader'),
      import('./ui/App'),
    ]);
    diagnostics.installThreeLoadingDiagnostics(three.DefaultLoadingManager);
    void startup.preloadGameSession();
    const LegacyApp = appModule.default;
    renderApplication(<LegacyApp />);
  } catch (error) {
    const exception = error instanceof Error ? error : new Error(String(error));
    console.error('[GANJA DYNASTY] Échec du chargement des modules initiaux.', exception);
    diagnostics?.logException(exception, 'runtime', 'application.bootstrap.failed');
    renderApplication(
      <main className="application-crash" role="alert">
        <strong>GANJA DYNASTY n’a pas pu démarrer</strong>
        <p>Le chargement des modules initiaux a échoué :</p>
        <code>{exception.message}</code>
        <button onClick={() => diagnostics?.downloadDiagnosticReport()}>EXPORTER LE DIAGNOSTIC</button>
        <button onClick={() => window.location.reload()}>RECHARGER LE JEU</button>
      </main>,
    );
  }
}

void boot();
