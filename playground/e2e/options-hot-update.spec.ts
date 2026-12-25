import { expect, test } from 'playwright/test'
import { checkboxByLabel, dragLocator, gotoRoute, selectByLabel } from './helpers'

test('Drag Items option disables and re-enables real dragging without remounting the page', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  const item = page.locator('.gridster-item').filter({ has: page.getByLabel('drag handle') })
  const handle = item.getByLabel('drag handle')

  await (await checkboxByLabel(page, 'Drag Items')).uncheck()
  const disabledBefore = await item.boundingBox()
  if (!disabledBefore) {
    throw new Error('disabled drag item did not render')
  }
  await dragLocator(page, handle, 180, 90)
  await page.mouse.up()
  await page.waitForTimeout(250)
  const disabledAfter = await item.boundingBox()
  if (!disabledAfter) {
    throw new Error('disabled drag item vanished')
  }
  expect(
    Math.abs(disabledAfter.x - disabledBefore.x) + Math.abs(disabledAfter.y - disabledBefore.y),
  ).toBeLessThan(3)

  await (await checkboxByLabel(page, 'Drag Items')).check()
  const enabledBefore = await item.boundingBox()
  if (!enabledBefore) {
    throw new Error('enabled drag item did not render')
  }
  await dragLocator(page, handle, 180, 90)
  await page.mouse.up()
  await page.waitForTimeout(250)
  const enabledAfter = await item.boundingBox()
  if (!enabledAfter) {
    throw new Error('enabled drag item vanished')
  }
  expect(
    Math.abs(enabledAfter.x - enabledBefore.x) + Math.abs(enabledAfter.y - enabledBefore.y),
  ).toBeGreaterThan(5)
})

test('Resize Items option removes handlers and restores real resize behavior', async ({ page }) => {
  await gotoRoute(page, '/resize')
  await (await checkboxByLabel(page, 'Resize Items')).uncheck()
  await expect(page.locator('.gridster-item-resizable-handler')).toHaveCount(0)

  await (await checkboxByLabel(page, 'Resize Items')).check()
  await expect(page.locator('.handle-e')).not.toHaveCount(0)

  const item = page.locator('.gridster-item').nth(4)
  await item.scrollIntoViewIfNeeded()
  const before = await item.boundingBox()
  const handle = await item.locator('.handle-e').boundingBox()
  if (!before || !handle) {
    throw new Error('restored resize item or handle did not render')
  }

  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2 + 160, handle.y + handle.height / 2, {
    steps: 10,
  })
  await page.mouse.up()
  await page.waitForTimeout(250)

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('restored resize item vanished')
  }
  expect(after.width).toBeGreaterThan(before.width)
})

test('Display grid onDrag&Resize option only shows grid lines while dragging', async ({ page }) => {
  await gotoRoute(page, '/display-grid')
  const grid = page.locator('.gridster')
  await selectByLabel(page, 'Display grid lines', 'onDrag&Resize')
  await expect(grid).not.toHaveClass(/display-grid/)

  const item = page.locator('.gridster-item').first()
  const box = await item.boundingBox()
  if (!box) {
    throw new Error('display-grid item did not render')
  }

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 })
  await expect(grid).toHaveClass(/display-grid/)
  await page.mouse.up()
  await page.waitForTimeout(250)
  await expect(grid).not.toHaveClass(/display-grid/)
})
