import { defineConfig } from 'playwright/lib/common'

/**
 * Playwright config for vue3-gridster.
 *
 * Drives the dedicated e2e host (`packages/gridster/e2e/`) which mounts a
 * minimal Vue 3 app with one of four scenarios selected by `?scenario=`:
 *   swap, push, boundary, pipeline, race.
 *
 * The host is a real Vite dev server so the host page runs the published
 * .vue SFCs from `packages/gridster/src/lib/` exactly the way end users
 * see them — no test-only mocks.
 *
 * We use `playwright/lib/common` + `playwright/test` instead of the
 * `@playwright/test` package — only `playwright` is installed in this
 * monorepo (no separate test runner dep needed; the driver package ships
 * its own runner CLI and exposes `defineConfig`/`test`/`expect` through
 * subpath imports).
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: false, // share one dev server across tests; parallel tests would fight for it
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5175',
    headless: true,
    actionTimeout: 5000,
    navigationTimeout: 10000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'pnpm exec vite --config e2e/vite.config.ts',
    port: 5175,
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