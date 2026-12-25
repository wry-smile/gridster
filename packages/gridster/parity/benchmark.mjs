// Run from packages/gridster. Optional arguments are additional src directories.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import vue from '@vitejs/plugin-vue'
import { chromium } from 'playwright'
import { build } from 'vite'

const dir = resolve('parity/generated/bench')
const direct = resolve(dir, 'direct')
mkdirSync(direct, { recursive: true })
execFileSync('tar', ['-x', '-C', direct], {
  input: execFileSync('git', ['archive', '02e6c4a3', 'src']),
})
// Control: leave the old DOM writer untouched, but narrow the revision dependency
// to GridsterLines. This isolates list traversal from style binding overhead.
const local = resolve(dir, 'direct-local')
cpSync(direct, local, { recursive: true })
function patchControl(file, from, to) {
  const path = resolve(local, 'src/lib/vue', file)
  const source = readFileSync(path, 'utf8')
  if (!source.includes(from)) throw Error('Benchmark baseline changed: ' + file)
  writeFileSync(path, source.replace(from, to))
}
patchControl(
  'gridster.vue',
  'const revision = shallowRef(0)',
  'const revision = shallowRef(0)\nconst readRevision = () => revision.value',
)
patchControl('gridster.vue', ':revision="revision"', ':revision="readRevision"')
patchControl('gridster-lines.vue', 'revision: number', 'revision: () => number')
patchControl('gridster-lines.vue', 'void props.revision', 'props.revision()')
const sources = [direct + '/src', local + '/src', ...process.argv.slice(2), 'src']
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
})
try {
  const runs = []
  for (const source of sources) {
    const outDir = resolve(dir, 'bundle' + runs.length)
    await build({
      configFile: false,
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      logLevel: 'error',
      plugins: [vue()],
      resolve: { alias: { '../src/lib': resolve(source, 'lib/index.ts') } },
      build: {
        outDir,
        lib: {
          entry: resolve('parity/benchmark-host.ts'),
          formats: ['iife'],
          name: 'bench',
          fileName: () => 'grid.js',
          cssFileName: 'grid',
        },
      },
    })
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error))
    await page.setContent('<div id="app"></div>')
    await page.addStyleTag({
      content:
        readFileSync(outDir + '/grid.css', 'utf8') + ' .gridster-item{transition:none!important}',
    })
    await page.addScriptTag({ path: outDir + '/grid.js' })
    await page.evaluate(() => window.initBench())
    runs.push({ source, page, errors, times: [] })
  }
  for (let round = 0; round < 9; round++) {
    for (const run of runs) {
      await run.page.bringToFront()
      const result = await run.page.evaluate(() => window.runBench())
      if (run.errors.length) throw run.errors[0]
      if (round >= 2) run.times.push(result)
    }
    runs.push(runs.shift())
  }
  console.log(browser.version())
  for (const { source, times } of runs) {
    console.log(
      source,
      JSON.stringify(
        Object.fromEntries(
          Object.keys(times[0]).map((k) => [k, times.map((t) => t[k]).sort((a, b) => a - b)]),
        ),
      ),
    )
  }
} finally {
  await browser.close()
}
