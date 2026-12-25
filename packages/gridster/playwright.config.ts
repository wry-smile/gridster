import { defineConfig } from 'playwright/lib/common'

/**
 * Playwright config for gridster.
 *
 * Drives the dedicated e2e host in `packages/gridster/e2e/`.
 * The host imports source files from `src/lib`, so these tests exercise the
 * Vue SFC adapter plus browser mouse events before the library is bundled.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5178',
    headless: true,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    actionTimeout: 5000,
    navigationTimeout: 10000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node_modules/.bin/vite --config e2e/vite.config.ts',
    port: 5178,
    reuseExistingServer: true,
    timeout: 30000,
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
})
