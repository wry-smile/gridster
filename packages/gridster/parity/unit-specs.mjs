import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const source = '../../reference/angular-gridster2/projects/angular-gridster2/src/lib/tests'
const dest = 'parity/generated/unit'
mkdirSync(dest, { recursive: true })
for (const file of readdirSync(source).filter((name) => name.endsWith('.spec.ts'))) {
  const original = readFileSync(`${source}/${file}`, 'utf8')
  // Preserve all cases and assertions. Replace Angular fixture construction and DOM selectors.
  const test = original
    .replace(/^import .* from '@angular\/.*';$/gm, '')
    .replace(/from '\.\.\/(gridster[\w.]*)'/g, (_, name) => {
      const moduleName = name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
      return `from '../../../src/lib/core/${moduleName}'`
    })
    .replace("from '../../public_api'", "from '../../../src/lib'")
    .replace(/@Component\(\{([\s\S]*?)\}\)\s*class (\w+) \{/g, (_, metadata, name) => {
      const template = metadata.match(/template: `([\s\S]*?)`/)[1]
      return `class ${name} { static template = ${JSON.stringify(template)};`
    })
    .replace(/await TestBed\.configureTestingModule\([\s\S]*?\)\.compileComponents\(\);/g, '')
    .replace(
      /TestBed\.configureTestingModule\(\{ providers: \[provideZonelessChangeDetection\(\)\] \}\);/g,
      '',
    )
    .replace(
      /TestBed\.configureTestingModule\(\{ providers: \[\{ provide: PLATFORM_ID, useValue: 'server' \}\] \}\);/g,
      'serverMode(true);',
    )
    .replace('TestBed.configureTestingModule({ imports: [SwapGrid] });', '')
    .replaceAll('TestBed.resetTestingModule()', 'serverMode(false)')
    .replaceAll('TestBed.createComponent(', 'mountFixture(')
    .replaceAll('TestBed.tick()', 'fixture.detectChanges()')
    .replaceAll(
      'fixture.debugElement.query(By.directive(Gridster)).componentInstance',
      'fixture.grid',
    )
    .replaceAll(
      'fixture.debugElement.queryAll(By.directive(GridsterItem)).map(el => el.componentInstance as GridsterItem)',
      'fixture.grid.grid',
    )
    .replaceAll('fixture.changeDetectorRef.detectChanges()', 'fixture.detectChanges()')
    .replaceAll("fixture.componentRef.setInput('options', ", 'fixture.setOptions(')
    .replace(/createComponent\(GridsterItem, \{[\s\S]*?\n {4}\}\);/, 'mountDetachedItem(grid);')
    .replaceAll('ref.changeDetectorRef.detectChanges()', 'ref.detectChanges()')
    .replace(/(querySelector(?:All)?(?:<[^>]+>)?\(')gridster/g, '$1.gridster')
    .replace(
      /fixture\.debugElement\s*\.queryAll\(By.directive\(GridsterItem\)\)\s*\.map\(d => d.componentInstance as GridsterItem\)/g,
      'fixture.grid.grid',
    )
    .replaceAll('cdRef: { markForCheck: () => checked++ }', 'invalidate: () => checked++')
    .replaceAll('cdRef: { markForCheck: vi.fn() }', 'invalidate: vi.fn()')
    .replaceAll(
      'gridster as never, zone as never, cdRef as never',
      'Object.assign(gridster, { invalidate: () => cdRef.markForCheck() }) as never',
    )
    .replace(
      /document\.createElement\('(gridster(?:-item)?)'\)/g,
      "Object.assign(document.createElement('div'), { className: '$1' })",
    )
    .replace(
      /gridWith\(\{ items: (first|second) \}\)/g,
      'gridWith({ items: typeof $1 === "function" ? asRef($1) : $1 })',
    )
  if (/TestBed\.|@Component\(/.test(test)) throw new Error(`Unmapped fixture in ${file}`)
  writeFileSync(
    `${dest}/${file}`,
    `import { asRef, mountFixture, mountDetachedItem, serverMode, signal } from '../../fixture'\n${test}`,
  )
}
