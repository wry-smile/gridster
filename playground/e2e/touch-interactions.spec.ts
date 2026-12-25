import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'
import { gotoRoute, gridCellPoint } from './helpers'

test.use({
  hasTouch: true,
  viewport: { width: 1280, height: 800 },
})

async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  steps = 12,
) {
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: from.x, y: from.y }],
  })

  for (let step = 1; step <= steps; step++) {
    const progress = step / steps
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: from.x + (to.x - from.x) * progress,
          y: from.y + (to.y - from.y) * progress,
        },
      ],
    })
  }

  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await client.detach()
  await page.waitForTimeout(250)
}

test('Drag page supports touch dragging from the configured handle', async ({ page }) => {
  await gotoRoute(page, '/drag')
  const item = page.locator('.gridster-item').filter({ has: page.getByLabel('drag handle') })
  const before = await item.boundingBox()
  const handle = await item.getByLabel('drag handle').boundingBox()
  if (!before || !handle) {
    throw new Error('touch drag item or handle did not render')
  }

  await touchDrag(
    page,
    { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 },
    { x: handle.x + handle.width / 2 + 180, y: handle.y + handle.height / 2 + 110 },
  )

  await expect(page.getByText(/stop: item #/)).toBeVisible()
  const after = await item.boundingBox()
  if (!after) {
    throw new Error('touch dragged item vanished')
  }
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(5)
})

test('Resize page supports touch resizing from the east handle', async ({ page }) => {
  await gotoRoute(page, '/resize')
  const item = page.locator('.gridster-item').nth(4)
  await item.scrollIntoViewIfNeeded()
  const before = await item.boundingBox()
  const handle = await item.locator('.handle-e').boundingBox()
  if (!before || !handle) {
    throw new Error('touch resize item or handle did not render')
  }

  await touchDrag(
    page,
    { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 },
    { x: handle.x + handle.width / 2 + 170, y: handle.y + handle.height / 2 },
  )

  const after = await item.boundingBox()
  if (!after) {
    throw new Error('touch resized item vanished')
  }
  expect(after.width).toBeGreaterThan(before.width)
})

test('Empty Cell page supports touch drag selection on empty grid space', async ({ page }) => {
  await gotoRoute(page, '/empty-cell')
  const point = await gridCellPoint(page, 4, 2)
  const end = await gridCellPoint(page, 5, 3)

  await touchDrag(page, point, end)

  await expect(page.getByText(/drag \(/)).toBeVisible()
})
