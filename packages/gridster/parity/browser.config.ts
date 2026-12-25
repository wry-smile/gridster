import process from 'node:process'
import { defineConfig } from 'playwright/test'

const target = process.env.TARGET === 'vue' ? 'vue' : 'angular'
const firefox = process.env.BROWSER === 'firefox'
const browserName = firefox ? 'firefox' : 'chromium'
const classic = !firefox && process.env.CLASSIC_SCROLLBAR === '1'
const variant = classic ? 'classic' : browserName
const port = (target === 'vue' ? 4324 : 4321) + (firefox ? 10 : 0)
const baseURL = `http://127.0.0.1:${port}/`
export default defineConfig({
  testDir: target === 'vue' ? 'generated/browser-vue' : 'generated/browser',
  outputDir: `results/${target}-${variant}-artifacts`,
  workers: 3,
  fullyParallel: true,
  timeout: 120000,
  reporter: [['list'], ['json', { outputFile: `results/${target}-${variant}.json` }]],
  use: {
    baseURL,
    viewport: { width: 1400, height: 1300 },
    browserName,
    channel: firefox ? undefined : 'chromium',
    launchOptions: firefox
      ? {}
      : {
          executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
          ignoreDefaultArgs: ['--hide-scrollbars'],
        },
  },
  webServer: {
    command: `node ../../../reference/angular-gridster2/e2e/server.mjs generated/${target}/${classic ? 'classic' : 'browser'} ${port}`,
    url: baseURL,
  },
})
