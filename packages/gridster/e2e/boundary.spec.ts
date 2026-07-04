import { expect, test } from 'playwright/test'

/**
 * Scenario: `boundary`
 *
 * Single item at (x=2, y=1) — middle of the grid. With
 * `enableBoundaryControl: true`, dragging it past the left/top edges
 * of the grid should clip the drag — the item cannot leave the grid
 * bounds.
 *
 * Pre-fix gap: e2e in `gridsterE2E.spec.ts` tested boundary but the
 * assertions were meaningless (jsdom offsetWidth=0 → no real drag).
 */

test('dragging up past the grid top clips the item to the top edge', async ({ page }) => {
  await page.goto('/?scenario=boundary')

  const item = page.locator('[data-item-id="1"]')
  await expect(item).toBeVisible()
  await page.waitForTimeout(300)

  const start = await item.boundingBox()
  if (!start) throw new Error('item did not mount')

  // The stage is positioned inside a 1000px wide container with 0 top
  // padding. The gridster root sits flush with the top, so the item
  // cannot go above y ≈ 0. We try to drag it WAY up (negative y).
  await item.hover()
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2, { steps: 5 })
  await page.mouse.move(start.x + start.width / 2, -200, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const end = await item.boundingBox()
  if (!end) throw new Error('item vanished after drag')

  // The item's top should NOT have gone negative — boundary control
  // clips it to within the grid. Use a small tolerance for sub-pixel
  // rounding.
  expect(end.y).toBeGreaterThanOrEqual(-1)
  // And it shouldn't have ended up wildly above its starting y.
  expect(end.y).toBeLessThan(start.y)
})

test('dragging left past the grid left edge clips the item to the left edge', async ({ page }) => {
  await page.goto('/?scenario=boundary')

  const item = page.locator('[data-item-id="1"]')
  await expect(item).toBeVisible()
  await page.waitForTimeout(300)

  const start = await item.boundingBox()
  if (!start) throw new Error('item did not mount')

  // Drag far to the left (negative x).
  await item.hover()
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2, { steps: 5 })
  await page.mouse.move(-500, start.y + start.height / 2, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const end = await item.boundingBox()
  if (!end) throw new Error('item vanished after drag')

  // Item must not have crossed x=0 — boundary control clips.
  expect(end.x).toBeGreaterThanOrEqual(-1)
})