import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained dist/index.html (JS, CSS and art inlined): that file is what gets published to the artifact.
export default defineConfig({
  plugins: [viteSingleFile()],
  optimizeDeps: { include: ['three/addons/controls/OrbitControls.js'] },
  build: { chunkSizeWarningLimit: 4000 },
  // One fixed port: a second `npm run dev` fails instead of starting a duplicate on the next free port.
  server: { port: 5219, strictPort: true },
});
