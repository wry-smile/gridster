import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const source = '../../reference/angular-gridster2/e2e'
const dest = 'parity/generated/browser'
mkdirSync(dest, { recursive: true })
for (const file of readdirSync(source).filter(
  (name) => name.endsWith('.spec.ts') || name === 'helpers.ts',
)) {
  const test = readFileSync(`${source}/${file}`, 'utf8')
  writeFileSync(`${dest}/${file}`, test.replaceAll('@playwright/test', 'playwright/test'))
}

const vueDest = `${dest}-vue`
mkdirSync(vueDest, { recursive: true })
for (const file of readdirSync(dest)) {
  const test = readFileSync(`${dest}/${file}`, 'utf8')
  writeFileSync(
    `${vueDest}/${file}`,
    test
      // Removing the planner selector leaves 103 options and all 22 callbacks.
      .replace('shown.length === 104', "shown.length === 103 && !shown.includes('newPush')")
      .replace('all.length === 104', "all.length === 103 && !all.includes('newPush')")
      // A Vue item is identified by its class. Preserve the focus check on the actual item root.
      .replace(
        'document.activeElement?.nodeName',
        "document.activeElement?.matches('.gridster-item') ? 'GRIDSTER-ITEM' : document.activeElement?.nodeName",
      )
      .replace(/\bng\s*\.(getComponent|getOwningComponent|applyChanges)\(/g, 'window.parity.$1(')
      .replace(/(?<=['"` ])gridster(?=(?:-item|-preview)?[. '"`,])/g, '.gridster'),
  )
}
