import { expect, test } from 'playwright/test'
import {
  checkboxByLabel,
  dragLocator,
  fillNumberByLabel,
  gotoRoute,
  gridCellPoint,
  selectByLabel,
} from './helpers'

async function textInputByLabel(page: Parameters<typeof gotoRoute>[0], label: string) {
  const input = page
    .locator('label')
    .filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'i') })
    .locator('input[type="text"]')
  await expect(input).toHaveCount(1)
  return input
}

test('Drag page only starts from the configured handle and ignores content areas', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  const contentItem = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
  const content = contentItem.locator('.gridster-item-content')
  const handle = contentItem.getByLabel('drag handle')

  await dragLocator(page, content, 180, 0)
  await page.mouse.up()
  await expect(page.getByText(/\(no drag events yet/)).toBeVisible()

  await (await checkboxByLabel(page, 'Ignore Content')).check()
  const handleClass = await textInputByLabel(page, 'Drag Handle Class')
  await handleClass.fill('missing-handle')
  await handleClass.dispatchEvent('change')
  await dragLocator(page, handle, 180, 0)
  await page.mouse.up()
  await expect(page.getByText(/\(no drag events yet/)).toBeVisible()

  await handleClass.fill('drag-handler')
  await handleClass.dispatchEvent('change')
  await dragLocator(page, handle, 180, 120)
  await expect(page.getByText(/start: item #/)).toBeVisible()
  await page.mouse.up()
  await expect(page.getByText(/stop: item #/)).toBeVisible()
})

test('Drag page honors delayStart before starting a real drag', async ({ page }) => {
  await gotoRoute(page, '/drag')
  const item = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
  const handle = item.getByLabel('drag handle')
  const box = await handle.boundingBox()
  if (!box) {
    throw new Error('drag handle did not render')
  }

  await fillNumberByLabel(page, 'Delay Start (ms)', '450')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 120, y, { steps: 4 })
  await page.waitForTimeout(150)
  await expect(page.getByText(/\(no drag events yet/)).toBeVisible()

  await page.waitForTimeout(400)
  await expect(page.getByText(/start: item #/)).toBeVisible()
  await page.mouse.up()
  await expect(page.getByText(/stop: item #/)).toBeVisible()
})

test('Empty Cell page supports drag-created areas and HTML5 drop callbacks', async ({ page }) => {
  await gotoRoute(page, '/empty-cell')
  await (await checkboxByLabel(page, 'click')).uncheck()
  await (await checkboxByLabel(page, 'context menu')).uncheck()

  const start = await gridCellPoint(page, 5, 0)
  const end = await gridCellPoint(page, 5, 1)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByText(/drag \(/)).toBeVisible()

  await (await checkboxByLabel(page, 'drag')).uncheck()
  const drop = await gridCellPoint(page, 4, 1)
  await page.locator('.gridster').evaluate((grid, point) => {
    const dataTransfer = new DataTransfer()
    grid.dispatchEvent(
      new DragEvent('dragover', {
        clientX: point.x,
        clientY: point.y,
        bubbles: true,
        cancelable: true,
        dataTransfer,
      }),
    )
    grid.dispatchEvent(
      new DragEvent('drop', {
        clientX: point.x,
        clientY: point.y,
        bubbles: true,
        cancelable: true,
        dataTransfer,
      }),
    )
  }, drop)
  await expect(page.getByText(/drop \(/)).toBeVisible()
})

test('Resize page changes size from east, south and southeast handles', async ({ page }) => {
  for (const { handle, dx, dy } of [
    { handle: 'e', dx: 180, dy: 0 },
    { handle: 's', dx: 0, dy: 160 },
    { handle: 'se', dx: 160, dy: 140 },
  ]) {
    await gotoRoute(page, '/resize')
    const item = page.locator('.gridster-item').nth(4)
    await item.scrollIntoViewIfNeeded()
    const before = await item.boundingBox()
    if (!before) {
      throw new Error('resizable item did not render')
    }
    const grip = item.locator(`.handle-${handle}`)
    const gripBox = await grip.boundingBox()
    if (!gripBox) {
      throw new Error(`${handle} resize handle did not render`)
    }
    const startPoint = { x: gripBox.x + gripBox.width / 2, y: gripBox.y + gripBox.height / 2 }

    await page.mouse.move(startPoint.x, startPoint.y)
    await page.mouse.down()
    await page.mouse.move(startPoint.x + dx, startPoint.y + dy, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(250)

    const after = await item.boundingBox()
    if (!after) {
      throw new Error('resized item vanished')
    }
    if (handle === 'se') {
      expect(after.width + after.height).toBeGreaterThan(before.width + before.height)
    } else if (dx > 0) {
      expect(after.width).toBeGreaterThan(before.width)
    } else if (dy > 0) {
      expect(after.height).toBeGreaterThan(before.height)
    }
  }
})

test('Grid Types page applies scroll overflow modes dynamically', async ({ page }) => {
  await gotoRoute(page, '/grid-types')

  await selectByLabel(page, 'gridType', 'scrollVertical')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-y', 'auto')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-x', 'hidden')

  await selectByLabel(page, 'gridType', 'scrollHorizontal')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-x', 'auto')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-y', 'hidden')

  await selectByLabel(page, 'gridType', 'fixed')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-x', 'auto')
  await expect(page.locator('.gridster')).toHaveCSS('overflow-y', 'auto')
})

test('Drag page auto-scrolls vertically near the lower edge and respects disableScrollVertical', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  await selectByLabel(page, 'Grid Type', 'scrollVertical')
  const grid = page.locator('.gridster')
  await expect(grid).toHaveCSS('overflow-y', 'auto')

  const handle = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
    .getByLabel('drag handle')
  const handleBox = await handle.boundingBox()
  const gridBox = await grid.boundingBox()
  if (!handleBox || !gridBox) {
    throw new Error('drag handle or grid did not render')
  }

  await grid.evaluate((el) => (el.scrollTop = 0))
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(handleBox.x + handleBox.width / 2, gridBox.y + gridBox.height - 4, {
    steps: 16,
  })
  await page.waitForTimeout(220)
  const enabledScrollTop = await grid.evaluate((el) => el.scrollTop)
  await page.mouse.up()

  expect(enabledScrollTop).toBeGreaterThan(0)

  await gotoRoute(page, '/drag')
  await selectByLabel(page, 'Grid Type', 'scrollVertical')
  await (await checkboxByLabel(page, 'Disable Vertical Scroll')).check()
  const disabledGrid = page.locator('.gridster')
  const disabledHandle = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
    .getByLabel('drag handle')
  const disabledHandleBox = await disabledHandle.boundingBox()
  const disabledGridBox = await disabledGrid.boundingBox()
  if (!disabledHandleBox || !disabledGridBox) {
    throw new Error('disabled drag handle or grid did not render')
  }

  await disabledGrid.evaluate((el) => (el.scrollTop = 0))
  await page.mouse.move(
    disabledHandleBox.x + disabledHandleBox.width / 2,
    disabledHandleBox.y + disabledHandleBox.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    disabledHandleBox.x + disabledHandleBox.width / 2,
    disabledGridBox.y + disabledGridBox.height - 4,
    { steps: 16 },
  )
  await page.waitForTimeout(220)
  const disabledScrollTop = await disabledGrid.evaluate((el) => el.scrollTop)
  await page.mouse.up()

  expect(disabledScrollTop).toBe(0)
})

test('Drag page auto-scrolls horizontally near the right edge and respects disableScrollHorizontal', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  await selectByLabel(page, 'Grid Type', 'scrollHorizontal')
  const grid = page.locator('.gridster')
  await expect(grid).toHaveCSS('overflow-x', 'auto')

  const handle = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
    .getByLabel('drag handle')
  const handleBox = await handle.boundingBox()
  const gridBox = await grid.boundingBox()
  if (!handleBox || !gridBox) {
    throw new Error('drag handle or grid did not render')
  }

  await grid.evaluate((el) => (el.scrollLeft = 0))
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(gridBox.x + gridBox.width - 4, handleBox.y + handleBox.height / 2, {
    steps: 16,
  })
  await page.waitForTimeout(220)
  const enabledScrollLeft = await grid.evaluate((el) => el.scrollLeft)
  await page.mouse.up()

  expect(enabledScrollLeft).toBeGreaterThan(0)

  await gotoRoute(page, '/drag')
  await selectByLabel(page, 'Grid Type', 'scrollHorizontal')
  await (await checkboxByLabel(page, 'Disable Horizontal Scroll')).check()
  const disabledGrid = page.locator('.gridster')
  const disabledHandle = page
    .locator('.gridster-item')
    .filter({ has: page.getByText('Some content that you can click') })
    .getByLabel('drag handle')
  const disabledHandleBox = await disabledHandle.boundingBox()
  const disabledGridBox = await disabledGrid.boundingBox()
  if (!disabledHandleBox || !disabledGridBox) {
    throw new Error('disabled drag handle or grid did not render')
  }

  await disabledGrid.evaluate((el) => (el.scrollLeft = 0))
  await page.mouse.move(
    disabledHandleBox.x + disabledHandleBox.width / 2,
    disabledHandleBox.y + disabledHandleBox.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    disabledGridBox.x + disabledGridBox.width - 4,
    disabledHandleBox.y + disabledHandleBox.height / 2,
    { steps: 16 },
  )
  await page.waitForTimeout(220)
  const disabledScrollLeft = await disabledGrid.evaluate((el) => el.scrollLeft)
  await page.mouse.up()

  expect(disabledScrollLeft).toBe(0)
})

test('RTL page applies horizontal resize direction mapping', async ({ page }) => {
  for (const { index, handle, dx, assert } of [
    { index: 0, handle: 'e', dx: -220, assert: 'shrinks' },
    { index: 10, handle: 'w', dx: -220, assert: 'grows' },
  ]) {
    await gotoRoute(page, '/rtl')
    const item = page.locator('.gridster-item').nth(index)
    await item.scrollIntoViewIfNeeded()
    const before = await item.boundingBox()
    if (!before) {
      throw new Error('rtl resizable item did not render')
    }
    const grip = item.locator(`.handle-${handle}`)
    const gripBox = await grip.boundingBox()
    if (!gripBox) {
      throw new Error(`rtl ${handle} resize handle did not render`)
    }
    const x = gripBox.x + gripBox.width / 2
    const y = gripBox.y + gripBox.height / 2

    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(250)

    const after = await item.boundingBox()
    if (!after) {
      throw new Error('rtl resized item vanished')
    }
    if (assert === 'grows') {
      expect(after.width).toBeGreaterThan(before.width)
    } else {
      expect(after.width).toBeLessThan(before.width)
    }
  }
})

test('Push page nested push direction toggles reach the Gridster options', async ({ page }) => {
  await gotoRoute(page, '/push')
  await (await checkboxByLabel(page, 'Push East')).uncheck()

  const pushEast = await page
    .locator('.gridster-item')
    .first()
    .evaluate((el) => {
      let instance = (el as any).__vueParentComponent
      let gridster: any
      while (instance && !gridster) {
        gridster = instance.exposed?.$gridster ?? instance.exposed?.api
        const provides = instance.provides
        const symbol = provides
          ? Reflect.ownKeys(provides).find(
              (key) =>
                typeof key === 'symbol' &&
                ['GridsterStore', 'Gridster'].includes(key.description ?? ''),
            )
          : undefined
        gridster = gridster ?? (symbol ? provides[symbol] : undefined)
        instance = instance.parent
      }
      return (
        gridster?.$options?.() ??
        gridster?.config?.$options?.() ??
        gridster?.getOptionsStrict?.()
      )?.pushDirections.east
    })

  expect(pushEast).toBe(false)
})

test('Push page pushResizeItems shrinks collided items during real resize', async ({ page }) => {
  await gotoRoute(page, '/push')
  await (await checkboxByLabel(page, 'Push Resize Items')).check()
  await (await checkboxByLabel(page, 'Disable Push On Resize')).check()

  const source = page.locator('.gridster-item').nth(0)
  const target = page.locator('.gridster-item').nth(1)
  const sourceBefore = await source.boundingBox()
  const targetBefore = await target.boundingBox()
  const handle = await source.locator('.handle-e').boundingBox()
  if (!sourceBefore || !targetBefore || !handle) {
    throw new Error('push resize source/target did not render')
  }

  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 180, y, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(250)

  const sourceAfter = await source.boundingBox()
  const targetAfter = await target.boundingBox()
  if (!sourceAfter || !targetAfter) {
    throw new Error('push resize source/target vanished')
  }

  expect(sourceAfter.width).toBeGreaterThan(sourceBefore.width)
  expect(targetAfter.width).toBeLessThan(targetBefore.width)

  await gotoRoute(page, '/push')
  await (await checkboxByLabel(page, 'Disable Push On Resize')).check()
  const blockedSource = page.locator('.gridster-item').nth(0)
  const blockedBefore = await blockedSource.boundingBox()
  const blockedHandle = await blockedSource.locator('.handle-e').boundingBox()
  if (!blockedBefore || !blockedHandle) {
    throw new Error('blocked push resize source did not render')
  }

  const bx = blockedHandle.x + blockedHandle.width / 2
  const by = blockedHandle.y + blockedHandle.height / 2
  await page.mouse.move(bx, by)
  await page.mouse.down()
  await page.mouse.move(bx + 180, by, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(250)

  const blockedAfter = await blockedSource.boundingBox()
  if (!blockedAfter) {
    throw new Error('blocked push resize source vanished')
  }
  expect(blockedAfter.width).toBe(blockedBefore.width)
})
