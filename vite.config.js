import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build's commit, shown in Settings so testers' reports name the exact build ("+" means uncommitted changes).
let commit = 'unknown';
try { commit = execSync('git rev-parse --short HEAD').toString().trim() + (execSync('git status --porcelain').toString().trim() ? '+' : ''); } catch { /* not a git checkout */ }

// One self-contained dist/index.html (JS, CSS and art inlined): that file is what gets published to the artifact.
export default defineConfig({
  plugins: [viteSingleFile()],
  define: { __COMMIT__: JSON.stringify(commit) },
  optimizeDeps: { include: ['three/addons/controls/OrbitControls.js'] },
  build: { chunkSizeWarningLimit: 4000 },
  // One fixed port: a second `npm run dev` fails instead of starting a duplicate on the next free port.
  server: { port: 5219, strictPort: true },
});
