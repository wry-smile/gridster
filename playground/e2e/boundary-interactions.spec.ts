import { expect, test } from 'playwright/test'
import { checkboxByLabel, dragLocator, gotoRoute } from './helpers'

test('Drag page boundary control keeps dragged item inside the grid', async ({ page }) => {
  await gotoRoute(page, '/drag')
  await (await checkboxByLabel(page, 'Enable Boundary Control')).check()

  const grid = page.locator('.gridster')
  const item = page.locator('.gridster-item').first()
  const before = await item.boundingBox()
  const gridBox = await grid.boundingBox()
  if (!before || !gridBox) {
    throw new Error('boundary drag grid or item did not render')
  }

  await dragLocator(page, item, -500, -500)
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('boundary dragged item vanished')
  }
  expect(after.x).toBeGreaterThanOrEqual(gridBox.x - 2)
  expect(after.y).toBeGreaterThanOrEqual(gridBox.y - 2)
})

test('Drag page boundary control clamps resize at the right and bottom grid edges', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  await (await checkboxByLabel(page, 'Enable Boundary Control')).check()

  const grid = page.locator('.gridster')
  const item = page.locator('.gridster-item').filter({ hasText: 'Min rows & cols = 2' })
  await item.scrollIntoViewIfNeeded()
  const gridBox = await grid.boundingBox()
  const handle = await item.locator('.handle-se').boundingBox()
  if (!gridBox || !handle) {
    throw new Error('boundary resize grid/item/handle did not render')
  }

  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2 + 700, handle.y + handle.height / 2 + 700, {
    steps: 16,
  })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('boundary resized item vanished')
  }
  expect(after.x + after.width).toBeLessThanOrEqual(gridBox.x + gridBox.width + 2)
  expect(after.y + after.height).toBeLessThanOrEqual(gridBox.y + gridBox.height + 2)
})

test('Items page maxItemCols and maxItemRows constrain real resize', async ({ page }) => {
  await gotoRoute(page, '/items')
  const item = page.locator('.gridster-item').filter({ hasText: 'Max 2x2' })
  const before = await item.boundingBox()
  const handle = await item.locator('.handle-se').boundingBox()
  if (!before || !handle) {
    throw new Error('max constraint item or handle did not render')
  }

  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2 + 260, handle.y + handle.height / 2 + 220, {
    steps: 12,
  })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('max constraint item vanished')
  }
  expect(after.width).toBeLessThanOrEqual(before.width + 3)
  expect(after.height).toBeLessThanOrEqual(before.height + 3)
})
