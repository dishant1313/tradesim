import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:42783',
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 42783 --strictPort',
    url: 'http://127.0.0.1:42783',
  },
});
