import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import process from 'node:process'
import { stripVTControlCharacters } from 'node:util'

const upstream = '../../reference/angular-gridster2'
const revision = execFileSync('git', ['-C', upstream, 'rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim()
const rows = [
  [
    'revision',
    'suite',
    'file',
    'test',
    'angular',
    'vue',
    'angular failure',
    'vue failure',
    'comparison',
  ],
]

function collect(target, suite) {
  const suffix = suite === 'unit' ? '' : `-${suite}`
  const report = JSON.parse(readFileSync(`parity/results/${target}${suffix}.json`, 'utf8'))
  const entries = new Map()
  function add(file, title, status, messages) {
    const key = JSON.stringify([basename(file), title])
    if (entries.has(key)) throw new Error(`Duplicate test ${key}`)
    const failure = messages
      .map((message) => stripVTControlCharacters(message).split('\n')[0])
      .join(' / ')
    entries.set(key, { status, failure })
  }
  if (suite === 'unit') {
    for (const file of report.testResults) {
      for (const test of file.assertionResults)
        add(file.name, test.fullName, test.status, test.failureMessages)
    }
  } else {
    if (report.errors.length) throw new Error(report.errors[0].message)
    function visit(group, parents) {
      for (const spec of group.specs) {
        for (const test of spec.tests) {
          const result = test.results.at(-1)
          add(
            spec.file,
            [...parents, spec.title].join(' > '),
            result?.status ?? 'missing',
            result?.errors.map((error) => error.message ?? error.value) ?? [],
          )
        }
      }
      for (const child of group.suites ?? []) visit(child, [...parents, child.title])
    }
    for (const group of report.suites) visit(group, [])
  }
  return entries
}

const suites = process.argv.slice(2)
for (const suite of suites.length ? suites : ['unit', 'chromium']) {
  const angular = collect('angular', suite)
  const vue = collect('vue', suite)
  const keys = new Set([...angular.keys(), ...vue.keys()])
  const counts = {}
  for (const key of [...keys].sort()) {
    const a = angular.get(key)
    const v = vue.get(key)
    const same = a && v && a.status === v.status && a.failure === v.failure
    const outcome = !same
      ? 'difference'
      : a.status === 'failed' && a.failure
        ? 'shared failure'
        : a.status
    counts[outcome] = (counts[outcome] ?? 0) + 1
    if (outcome !== 'passed' && !(suite === 'firefox' && outcome === 'skipped'))
      process.exitCode = 1
    rows.push([
      revision,
      suite,
      ...JSON.parse(key),
      a?.status ?? 'missing',
      v?.status ?? 'missing',
      a?.failure ?? '',
      v?.failure ?? '',
      outcome,
    ])
  }
  process.stdout.write(`${JSON.stringify({ suite, total: keys.size, counts })}\n`)
  if (keys.size < (suite === 'unit' ? 730 : 86)) throw new Error(`Incomplete ${suite} results`)
}
const csv = rows
  .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(','))
  .join('\n')
writeFileSync('parity/report.csv', `${csv}\n`)
