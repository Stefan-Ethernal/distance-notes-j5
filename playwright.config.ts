import { defineConfig, devices } from '@playwright/test';

const port = process.env['E2E_PORT'] || '3100';
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env['CI']),
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node dist/server/main.js',
    url: baseURL,
    env: { PORT: port },
    reuseExistingServer: false,
  },
});
