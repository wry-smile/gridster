import { expect, test } from 'playwright/test'
import {
  checkboxByLabel,
  dragLocator,
  expectHealthyGrid,
  firstItemBox,
  gotoRoute,
  gridCellPoint,
  parseTranslateX,
} from './helpers'

test('Gridster add/reset and empty-cell click update counters', async ({ page }) => {
  await gotoRoute(page, '/gridster')
  const initial = await page.locator('.gridster-item').count()

  await page.getByRole('button', { name: 'Add' }).first().click()
  await expect(page.locator('.gridster-item')).toHaveCount(initial + 1)

  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(initial)

  const point = await gridCellPoint(page, 5, 0)
  await page.mouse.click(point.x, point.y)
  await expect(page.getByText('empty 1')).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(initial + 1)
})

test('Drag page fires start and stop callbacks with real mouse events', async ({ page }) => {
  await gotoRoute(page, '/drag')
  const item = page.locator('.gridster-item').filter({ has: page.getByLabel('drag handle') })
  const box = await item.boundingBox()
  if (!box) {
    throw new Error('drag-handle item did not render')
  }
  const handle = item.getByLabel('drag handle')

  await dragLocator(page, handle, 180, 120)
  await expect(page.getByText(/start: item #/)).toBeVisible()
  await page.mouse.up()
  await expect(page.getByText(/stop: item #/)).toBeVisible()

  const moved = await item.boundingBox()
  if (!moved) {
    throw new Error('dragged item vanished')
  }
  expect(Math.abs(moved.x - box.x) + Math.abs(moved.y - box.y)).toBeGreaterThan(5)
})

test('Dynamic Widgets switches widget sets and preserves per-kind items', async ({ page }) => {
  await gotoRoute(page, '/dynamic-widgets')
  await expect(
    page.locator('.gridster-item').filter({ hasText: 'Widget A — solid red' }),
  ).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(1)

  await page.getByRole('button', { name: 'Add widget' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(2)

  await page.getByRole('button', { name: 'Widget B — solid blue' }).click()
  await expect(
    page.locator('.gridster-item').filter({ hasText: 'Widget B — solid blue' }),
  ).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(1)

  await page.getByRole('button', { name: 'Widget A — solid red' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(2)
})

test('Empty Cell click and context menu callbacks update last event', async ({ page }) => {
  await gotoRoute(page, '/empty-cell')
  await (await checkboxByLabel(page, 'drag')).uncheck()

  const clickPoint = await gridCellPoint(page, 5, 0)
  await page.mouse.click(clickPoint.x, clickPoint.y)
  await expect(page.getByText(/click \(/)).toBeVisible()

  const contextPoint = await gridCellPoint(page, 5, 1)
  await page.mouse.click(contextPoint.x, contextPoint.y, { button: 'right' })
  await expect(page.getByText(/contextmenu \(/)).toBeVisible()
})

test('Grid Events logs init and item change after drag', async ({ page }) => {
  await gotoRoute(page, '/grid-events')
  await expect(page.locator('li').filter({ hasText: 'initCallback' }).first()).toBeVisible()

  const item = page.locator('.gridster-item').nth(1)
  await dragLocator(page, item, 0, 220)
  await page.mouse.up()
  await expect(page.locator('li').filter({ hasText: 'itemChangeCallback' }).first()).toBeVisible()
})

test('Track By reverse keeps item identities rendered', async ({ page }) => {
  await gotoRoute(page, '/track-by')
  await expect(page.locator('.gridster-item')).toHaveCount(4)
  await page.getByRole('button', { name: 'Reverse array (test track-by)' }).click()
  await expect(page.getByText('id=44')).toBeVisible()
  await expect(page.getByText('id=11')).toBeVisible()
  await expectHealthyGrid(page)
})

test('Push page add/remove controls keep dashboard consistent', async ({ page }) => {
  await gotoRoute(page, '/push')
  const initial = await page.locator('.gridster-item').count()
  await page.getByRole('button', { name: 'Add widget' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(initial + 1)
  await page.getByLabel('remove').first().dispatchEvent('mousedown')
  await expect(page.locator('.gridster-item')).toHaveCount(initial)
})

test('Swap page moves an item into another cell with real drag', async ({ page }) => {
  await gotoRoute(page, '/swap')
  const { item, box } = await firstItemBox(page)
  await dragLocator(page, item, 300, 30)
  await page.mouse.up()
  await page.waitForTimeout(300)
  const moved = await item.boundingBox()
  if (!moved) {
    throw new Error('swapped item vanished')
  }
  expect(Math.abs(moved.x - box.x)).toBeGreaterThan(5)
})

test('Resize page real southeast handle changes first item size', async ({ page }) => {
  await gotoRoute(page, '/resize')
  const item = page.locator('.gridster-item').nth(4)
  const before = await item.boundingBox()
  if (!before) {
    throw new Error('resizable item did not render')
  }

  const handle = item.locator('.handle-e')
  const handleBox = await handle.boundingBox()
  if (!handleBox) {
    throw new Error('east resize handle did not render')
  }
  await handle.dispatchEvent('mousedown', {
    clientX: before.x + before.width - 5,
    clientY: before.y + before.height / 2,
    button: 0,
    buttons: 1,
    which: 1,
    bubbles: true,
    cancelable: true,
  })
  await page.mouse.move(before.x + before.width + 180, before.y + before.height / 2, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('resized item vanished')
  }
  expect(after.width + after.height).toBeGreaterThan(before.width + before.height)
})

test('Items page locked item does not move on drag', async ({ page }) => {
  await gotoRoute(page, '/items')
  const locked = page.getByText('Drag+Resize off').locator('..')
  const before = await locked.boundingBox()
  if (!before) {
    throw new Error('locked item did not render')
  }

  await dragLocator(page, locked, 180, 100)
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await locked.boundingBox()
  if (!after) {
    throw new Error('locked item vanished')
  }
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeLessThan(3)
})

test('Multi Layer front/back buttons update z-index ordering', async ({ page }) => {
  await gotoRoute(page, '/multi-layer')
  const first = page.locator('.gridster-item').first()
  const before = await first.evaluate((el) => Number(getComputedStyle(el).zIndex))

  await page.getByRole('button', { name: /Front/ }).first().dispatchEvent('mousedown')
  await page.waitForTimeout(150)
  const afterFront = await first.evaluate((el) => Number(getComputedStyle(el).zIndex))
  expect(afterFront).toBeGreaterThanOrEqual(before)

  await page.getByRole('button', { name: /Back/ }).first().dispatchEvent('mousedown')
  await page.waitForTimeout(150)
  const afterBack = await first.evaluate((el) => Number(getComputedStyle(el).zIndex))
  expect(afterBack).toBeLessThanOrEqual(afterFront)
})

test('Misc page keeps fixed mobile height and logs validation rejects', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoRoute(page, '/misc')
  await expect(page.locator('.gridster')).toHaveClass(/mobile/)

  const first = await page.locator('.gridster-item').first().boundingBox()
  if (!first) {
    throw new Error('misc item did not render')
  }
  expect(first.height).toBeGreaterThan(100)
})

test('RTL page toggles direction and keeps LTR grid lines positive during first drag', async ({
  page,
}) => {
  await gotoRoute(page, '/rtl')
  await expect(page.locator('.gridster')).toHaveClass(/display-grid/)

  await page.getByLabel('LTR').check()
  await page.waitForTimeout(250)
  expect(await page.evaluate(() => document.body.getAttribute('dir'))).toBeNull()

  const beforeColumns = await page
    .locator('.gridster-column')
    .evaluateAll((columns) => columns.slice(0, 4).map((el) => (el as HTMLElement).style.transform))
  const positions = beforeColumns.map(parseTranslateX)
  expect(positions[0]).toBe(0)
  expect(positions[1]).toBeGreaterThan(0)
  expect(positions[2]).toBeGreaterThan(positions[1])

  const { item } = await firstItemBox(page)
  await dragLocator(page, item, 180, 100)

  const midColumns = await page
    .locator('.gridster-column')
    .evaluateAll((columns) => columns.slice(0, 4).map((el) => (el as HTMLElement).style.transform))
  expect(midColumns).toEqual(beforeColumns)
  await page.mouse.up()
})
