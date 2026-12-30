import { defineConfig, devices } from '@playwright/test';

const port = process.env['E2E_PORT'] || '3100';
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env['CI']),
  // The tests share one database.
  workers: 1,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Recreates the database <name>_e2e first, then starts dist/server/main.js on it.
    command: 'node scripts/e2e-server.ts',
    url: baseURL,
    env: { PORT: port },
    reuseExistingServer: false,
  },
});
