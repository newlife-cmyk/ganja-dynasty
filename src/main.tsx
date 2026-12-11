import * as React from 'react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './ui/App';
import './ui/styles.css';
import * as THREE from 'three';
import { downloadDiagnosticReport, initializeGameDiagnostics, installThreeLoadingDiagnostics, logException } from './systems/diagnostics/gameDiagnostics';
import { preloadGameSession } from './systems/assets/startupPreloader';

initializeGameDiagnostics('0.12.3-preview.11');
installThreeLoadingDiagnostics(THREE.DefaultLoadingManager);
// Both playable zones and all current local world assets are buffered before
// App mounts the interactive Canvas. The UI shows the loading screen meanwhile.
void preloadGameSession();

class ApplicationErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GANJA DYNASTY] Erreur de démarrage de l’application.', error, info.componentStack);
    // The error is persisted locally so it remains exportable after reload.
    logException(error, 'react', 'application.boundary.crash', { componentStack: info.componentStack });
  }

  render() {
    if (this.state.error) {
      return <main className="application-crash" role="alert">
        <strong>GANJA DYNASTY n’a pas pu démarrer</strong>
        <p>Une erreur JavaScript a interrompu l’interface. Copie ce message pour le diagnostic :</p>
        <code>{this.state.error.message}</code>
        <button onClick={downloadDiagnosticReport}>EXPORTER LE DIAGNOSTIC</button>
        <button onClick={() => window.location.reload()}>RECHARGER LE JEU</button>
      </main>;
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ApplicationErrorBoundary>
      <App />
    </ApplicationErrorBoundary>
  </React.StrictMode>,
);
