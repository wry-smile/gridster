import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'
import { checkboxByLabel, dragLocator, gotoRoute } from './helpers'

async function waitForMobileState(page: Page, mobile: boolean) {
  const grid = page.locator('.gridster')
  if (mobile) {
    await expect(grid).toHaveClass(/mobile/)
  } else {
    await expect(grid).not.toHaveClass(/mobile/)
  }
  await page.waitForTimeout(400)
}

test('Home mobile mode stacks items and disables drag until the viewport returns to desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoRoute(page, '/')
  await waitForMobileState(page, true)

  const grid = page.locator('.gridster')
  await expect(grid).not.toHaveClass(/display-grid/)

  const item = page.locator('.gridster-item').first()
  const before = await item.boundingBox()
  if (!before) {
    throw new Error('mobile home item did not render')
  }

  await expect(item).toHaveCSS('position', 'relative')
  const positions = await page
    .locator('.gridster-item')
    .evaluateAll((items) =>
      items.slice(0, 4).map((item) => Math.round(item.getBoundingClientRect().top)),
    )
  expect(positions[1]).toBeGreaterThan(positions[0])
  expect(positions[2]).toBeGreaterThan(positions[1])

  await dragLocator(page, item, 120, 80)
  await page.mouse.up()
  await page.waitForTimeout(250)
  const blocked = await item.boundingBox()
  if (!blocked) {
    throw new Error('mobile home item vanished')
  }
  expect(Math.abs(blocked.x - before.x) + Math.abs(blocked.y - before.y)).toBeLessThan(3)

  await page.setViewportSize({ width: 1280, height: 800 })
  await waitForMobileState(page, false)
  await expect(grid).toHaveClass(/display-grid/)

  const desktopBefore = await item.boundingBox()
  if (!desktopBefore) {
    throw new Error('desktop home item did not render')
  }
  await dragLocator(page, item, 180, 90)
  await page.mouse.up()
  await page.waitForTimeout(250)

  const desktopAfter = await item.boundingBox()
  if (!desktopAfter) {
    throw new Error('desktop home item vanished')
  }
  expect(
    Math.abs(desktopAfter.x - desktopBefore.x) + Math.abs(desktopAfter.y - desktopBefore.y),
  ).toBeGreaterThan(5)
})

test('Resize handles are removed in mobile mode and restored after desktop resize', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoRoute(page, '/resize')
  await waitForMobileState(page, true)
  await expect(page.locator('.gridster-item-resizable-handler')).toHaveCount(0)

  await page.setViewportSize({ width: 1280, height: 800 })
  await waitForMobileState(page, false)
  await expect(page.locator('.handle-e')).not.toHaveCount(0)

  const item = page.locator('.gridster-item').nth(4)
  await item.scrollIntoViewIfNeeded()
  await page.waitForTimeout(250)
  const before = await item.boundingBox()
  const handle = await item.locator('.handle-e').boundingBox()
  if (!before || !handle) {
    throw new Error('desktop resize item or handle did not render')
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
    throw new Error('desktop resized item vanished')
  }
  expect(after.width).toBeGreaterThan(before.width)
})

test('Misc keepFixedHeightInMobile controls mobile item height calculation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoRoute(page, '/misc')
  await waitForMobileState(page, true)

  const first = page.locator('.gridster-item').first()
  const fixed = await first.boundingBox()
  if (!fixed) {
    throw new Error('misc mobile item did not render')
  }
  expect(fixed.height).toBeGreaterThanOrEqual(500)
  expect(fixed.height).toBeLessThan(520)

  await (await checkboxByLabel(page, 'keepFixedHeightInMobile')).uncheck()
  await page.waitForTimeout(250)

  const fluid = await first.boundingBox()
  if (!fluid) {
    throw new Error('misc mobile item vanished')
  }
  expect(fluid.height).toBeLessThan(fixed.height - 100)
})
