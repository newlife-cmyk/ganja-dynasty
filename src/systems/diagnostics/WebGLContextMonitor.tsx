import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { logDiagnostic } from './gameDiagnostics';

export type WebGLContextStatus = 'lost' | 'restored';

/**
 * Reports WebGL context loss/restoration without owning the canvas lifecycle.
 * Three.js keeps its own context listeners; preventDefault lets the browser
 * attempt restoration instead of permanently discarding the context.
 */
export function WebGLContextMonitor({
  onStatusChange,
}: {
  onStatusChange: (status: WebGLContextStatus) => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      logDiagnostic('error', 'webgl', 'context.lost', 'Le navigateur a perdu le contexte WebGL.', {
        eventType: event.type, canvas: { width: canvas.width, height: canvas.height },
      });
      onStatusChange('lost');
    };
    const handleRestored = () => {
      logDiagnostic('info', 'webgl', 'context.restored', 'Le contexte WebGL a été restauré.');
      onStatusChange('restored');
    };

    canvas.addEventListener('webglcontextlost', handleLost, false);
    canvas.addEventListener('webglcontextrestored', handleRestored, false);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      canvas.removeEventListener('webglcontextrestored', handleRestored, false);
    };
  }, [gl, onStatusChange]);

  return null;
}
