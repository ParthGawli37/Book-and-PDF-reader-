import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths let the built app run from any address, including a sub-folder.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.js'], environment: 'jsdom' },
});
