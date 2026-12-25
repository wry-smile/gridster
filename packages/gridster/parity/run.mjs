import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const upstream = resolve('../../reference/angular-gridster2')
const results = resolve('parity/results')
mkdirSync(results, { recursive: true })

// Keep going after assertion failures so both reports are available for comparison.
// A failed build, missing JSON or a crashed process cannot be used as a baseline.
function run(command, args, { cwd, env, output } = {}) {
  const report = output && resolve(results, output)
  if (report && existsSync(report)) unlinkSync(report)
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.signal || (report && !existsSync(report)) || (result.status && !report))
    throw new Error(`${command} ${args.join(' ')} failed (${result.signal ?? result.status})`)
  if (result.status) process.exitCode = result.status
}

const suites = ['unit']
const dom = pathToFileURL(resolve('parity/dom.mjs'))
const env = process.argv.includes('--local-dom')
  ? { NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${dom}`.trim() }
  : {}
if (!process.argv.includes('--unit')) {
  suites.push('chromium')
  if (process.argv.includes('--classic')) suites.push('classic')
  if (process.argv.includes('--firefox')) suites.push('firefox')
}
run(process.execPath, ['parity/unit-specs.mjs'])
run(
  'node_modules/.bin/ng',
  [
    'test',
    'angular-gridster2',
    '--build-target=gridster-app:build:development',
    '--watch=false',
    '--reporters=json',
    `--output-file=${resolve(results, 'angular.json')}`,
  ],
  { cwd: upstream, env, output: 'angular.json' },
)
run(resolve(upstream, 'node_modules/.bin/vitest'), ['run', '-c', 'parity/unit.config.ts'], {
  env,
  output: 'vue.json',
})
if (suites.includes('chromium')) run(process.execPath, ['parity/build-browser.mjs'])
if (suites.includes('classic')) run(process.execPath, ['parity/classic.mjs'])
for (const browser of suites.slice(1)) {
  for (const target of ['angular', 'vue']) {
    run('node_modules/.bin/playwright', ['test', '-c', 'parity/browser.config.ts'], {
      env: {
        TARGET: target,
        BROWSER: browser,
        CLASSIC_SCROLLBAR: browser === 'classic' ? '1' : '0',
      },
      output: `${target}-${browser}.json`,
    })
  }
}
const comparison = spawnSync(process.execPath, ['parity/compare.mjs', ...suites], {
  stdio: 'inherit',
})
if (comparison.status !== 0) process.exitCode = 1
