import { expect, test } from 'playwright/test'

/**
 * Scenario: `pipeline`
 *
 * Drives the full mousedown → dragMove → mouseup pipeline in a real
 * browser and asserts the public observable behaviour:
 *   - `dragInProgress` flips true during the drag and false after release
 *   - The item's DOM position changes between start and end of the drag
 *
 * The host renders `<Gridster>` which calls `provide(GridsterKey, gs)`
 * during setup. We retrieve the live Gridster class instance by reading
 * `Symbol(Gridster)` from any descendant <GridsterItem>'s
 * `__vueParentComponent.provides` cache. This is the real instance
 * running in the real browser — no mocks, no jsdom quirks.
 *
 * Pre-fix gap: this scenario was never exercised end-to-end because
 * jsdom returns clientWidth=0 → canBeDragged=false. P0-2 closes that
 * gap by using chromium.
 */

/** Read the live Gridster instance via the <GridsterItem> provide cache. */
async function getGridster(page: import('playwright/test').Page): Promise<{ dragInProgress: boolean, columns: number, rows: number } | null> {
  return await page.evaluate(() => {
    const item = document.querySelector('.gridster-item')
    const v = item && (item as unknown as { __vueParentComponent?: { provides?: Record<symbol, unknown> } }).__vueParentComponent
    if (!v?.provides) return null
    for (const s of Object.getOwnPropertySymbols(v.provides)) {
      if (String(s).includes('Gridster')) {
        const g = v.provides[s] as { dragInProgress: boolean, columns: number, rows: number }
        return { dragInProgress: g.dragInProgress, columns: g.columns, rows: g.rows }
      }
    }
    return null
  })
}

test('drag pipeline: dragInProgress flips true → false and item moves', async ({ page }) => {
  await page.goto('/?scenario=pipeline')

  // Wait until a <GridsterItem> mounts (so provides is populated).
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible', timeout: 5000 })
  await page.waitForTimeout(300)

  // Confirm starting dragInProgress=false.
  const before = await getGridster(page)
  expect(before).not.toBeNull()
  expect(before!.dragInProgress).toBe(false)

  const item = page.locator('[data-item-id="1"]')
  const start = await item.boundingBox()
  if (!start) throw new Error('item did not mount')

  // Start the drag.
  await item.hover()
  await page.mouse.down()
  // Mid-drag move.
  await page.mouse.move(start.x + start.width / 2 + 80, start.y + start.height / 2 + 80, { steps: 10 })

  // Assert dragInProgress=true WHILE the mouse is held down.
  const mid = await getGridster(page)
  expect(mid).not.toBeNull()
  expect(mid!.dragInProgress).toBe(true)

  // Release.
  await page.mouse.up()
  await page.waitForTimeout(300)

  // After release: dragInProgress flips back to false.
  const after = await getGridster(page)
  expect(after).not.toBeNull()
  expect(after!.dragInProgress).toBe(false)

  // Item should have moved. Snap-to-cell means we get grid-aligned
  // positions, not the raw pixel drag, so just verify the bbox differs.
  const end = await item.boundingBox()
  if (!end) throw new Error('item vanished after drag')
  expect(Math.abs(end.x - start.x) + Math.abs(end.y - start.y)).toBeGreaterThan(5)
})

test('no drag in progress → dragInProgress stays false even with mousemove on document', async ({ page }) => {
  await page.goto('/?scenario=pipeline')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible', timeout: 5000 })
  await page.waitForTimeout(200)

  await page.mouse.move(100, 100)
  await page.mouse.move(200, 200)
  await page.waitForTimeout(100)

  const g = await getGridster(page)
  expect(g).not.toBeNull()
  expect(g!.dragInProgress).toBe(false)
})