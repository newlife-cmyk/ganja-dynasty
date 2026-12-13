import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Browser-game delivery pipeline:
 * - route/world components are React.lazy chunks and are warmed at startup;
 * - engine vendors are separated so repeat visits can cache them independently;
 * - source maps stay local in dev, not published in production.
 */
export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  server: { host: '0.0.0.0' },
  build: {
    target: 'es2022',
    sourcemap: command === 'serve' || mode !== 'production',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) return undefined;
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalized)) return 'vendor-react';
          if (normalized.includes('/node_modules/playcanvas/')) return 'vendor-playcanvas';
          if (normalized.includes('/node_modules/three/')) return 'vendor-three';
          if (normalized.includes('/node_modules/@dimforge/') || normalized.includes('/node_modules/@react-three/rapier/')) return 'vendor-physics';
          if (normalized.includes('/node_modules/@react-three/') || normalized.includes('/node_modules/three-stdlib/') || normalized.includes('/node_modules/suspend-react/')) return 'vendor-r3f';
          if (normalized.includes('/node_modules/zustand/')) return 'vendor-state';
          return undefined;
        },
      },
    },
  },
}));
