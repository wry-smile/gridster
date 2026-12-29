import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const { version } = JSON.parse(readFileSync('packages/gridster/package.json', 'utf8'))
const tarball = `artifacts/wry-smile-gridster-${version}.tgz`
const dir = mkdtempSync('artifacts/check-')
try {
  const target = join(dir, 'node_modules/@wry-smile/gridster')
  mkdirSync(target, { recursive: true })
  execFileSync('tar', ['-xzf', tarball, '-C', target, '--strip-components=1'])
  const pkg = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@wry-smile/gridster')
  assert.equal(pkg.version, version)
  assert(!pkg.private)
  for (const file of [pkg.types, 'LICENSE', 'LICENSE.angular-gridster2', 'dist/gridster.css'])
    assert(readFileSync(join(target, file)).length)
  for (const load of ["require('@wry-smile/gridster')", "await import('@wry-smile/gridster')"]) {
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
      import {createRequire} from 'node:module'
      const require = createRequire(import.meta.url)
      const api = ${load}
      if(!api.Gridster || !api.GridsterItem || !api.useGridster) throw Error('Missing Vue exports')
      require.resolve('@wry-smile/gridster/styles.css')
    `,
      ],
      { cwd: dir, stdio: 'inherit' },
    )
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
