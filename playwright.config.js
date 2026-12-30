import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/app',
  fullyParallel: true,
  timeout: 20_000,
  use: {
    baseURL: 'http://localhost:4173',
    // Set CHROME_PATH to use a browser that is already installed.
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: { command: 'npm run teacher && npx vite build --mode test --outDir dist-test && npx vite preview --outDir dist-test --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
});
