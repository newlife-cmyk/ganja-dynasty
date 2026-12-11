import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import { downloadDiagnosticReport, logException } from '../systems/diagnostics/gameDiagnostics';

type Props = {
  zone: string;
  onRecover: () => void;
  children: ReactNode;
};

type State = { error: Error | null };

/** Keeps a scene failure local and gives the player a visible recovery path. */
export class WorldSceneBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[GANJA DYNASTY] La scène ${this.props.zone} a échoué.`, error, info.componentStack);
    logException(error, 'world', 'scene.boundary.crash', { zone: this.props.zone, componentStack: info.componentStack });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return <>
      <color attach="background" args={['#a8b99c']} />
      <ambientLight intensity={0.8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#40523a" roughness={1} />
      </mesh>
      <Html fullscreen>
        <div className="scene-crash-panel" role="alert">
          <strong>La zone n’a pas pu être chargée</strong>
          <span>{this.props.zone}</span>
          <code>{this.state.error.message || 'Erreur graphique inconnue'}</code>
          <button onClick={downloadDiagnosticReport}>EXPORTER LE DIAGNOSTIC</button>
          <button onClick={this.props.onRecover}>RETOURNER À SERRE 7</button>
          <small>Le jeu a isolé l’erreur pour éviter un écran noir. Les détails sont également inscrits dans la console du navigateur.</small>
        </div>
      </Html>
    </>;
  }
}
