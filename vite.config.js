import { defineConfig } from 'vite';

// These let the storyteller voice use several processor cores at once.
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  // Relative paths let the built app run from any address, including a sub-folder.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1600 },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web', '@wllama/wllama', 'pyodide'] },
  server: { headers },
  // public/_headers sends the same from a web host. "no-store" stops the browser
  // keeping a copy of the app on the device.
  preview: { headers: { ...headers, 'Cache-Control': 'no-store' } },
  test: { include: ['tests/unit/**/*.test.js'], environment: 'jsdom' },
});
