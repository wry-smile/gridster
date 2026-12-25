import { expect, test } from 'playwright/test'
import {
  checkboxByLabel,
  dragLocator,
  fillNumberByLabel,
  gotoRoute,
  gridCellPoint,
  selectByLabel,
} from './helpers'

async function gridItems(page: import('playwright/test').Page) {
  return page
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
      if (!gridster) {
        throw new Error('gridster store was not found')
      }
      const itemComponents =
        typeof gridster.getItemComponents === 'function'
          ? gridster.getItemComponents()
          : (gridster.runtime?.grid ?? gridster.grid)
      return itemComponents.map((item: any) => ({
        id: item.item().id,
        x: item.item().x,
        y: item.item().y,
        cols: item.item().cols,
        rows: item.item().rows,
        layerIndex: item.item().layerIndex,
        $x: item.$item().x,
        $y: item.$item().y,
        $cols: item.$item().cols,
        $rows: item.$item().rows,
        $layerIndex: item.$item().layerIndex,
      }))
    })
}

async function dispatchHtml5Drop(
  page: import('playwright/test').Page,
  point: { x: number; y: number },
) {
  await page.locator('.gridster').evaluate((grid, dropPoint) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.setData('text/plain', 'external item')
    grid.dispatchEvent(
      new DragEvent('dragover', {
        clientX: dropPoint.x,
        clientY: dropPoint.y,
        bubbles: true,
        cancelable: true,
        dataTransfer,
      }),
    )
    grid.dispatchEvent(
      new DragEvent('drop', {
        clientX: dropPoint.x,
        clientY: dropPoint.y,
        bubbles: true,
        cancelable: true,
        dataTransfer,
      }),
    )
    document.dispatchEvent(
      new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer }),
    )
  }, point)
}

test('Compact page compactGrid packs sparse items into row-major cells', async ({ page }) => {
  await gotoRoute(page, '/compact')
  const before = await gridItems(page)
  await selectByLabel(page, 'Compact Type', 'compactGrid')

  const items = await gridItems(page)
  expect(items.find((item: any) => item.id === 1)).toMatchObject({ x: 0, y: 0 })
  expect(items.map((item: any) => `${item.id}:${item.x},${item.y}`).join('|')).not.toBe(
    before.map((item: any) => `${item.id}:${item.x},${item.y}`).join('|'),
  )
  expect(items.every((item: any) => item.x >= 0 && item.y >= 0)).toBe(true)
})

test('Push page disabled push directions prevent eastward chain push during real drag', async ({
  page,
}) => {
  await gotoRoute(page, '/push')
  await (await checkboxByLabel(page, 'Push East')).uncheck()
  await (await checkboxByLabel(page, 'Push South')).uncheck()
  await (await checkboxByLabel(page, 'Push North')).uncheck()

  const before = await gridItems(page)
  const secondBefore = before.find((item: any) => item.id === 2)
  const first = page.locator('.gridster-item').nth(0)
  await dragLocator(page, first, 260, 0)
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await gridItems(page)
  expect(after.find((item: any) => item.id === 2)).toMatchObject(secondBefore)
})

test('Swap page swapWhileDragging moves the overlapped item before mouseup', async ({ page }) => {
  await gotoRoute(page, '/swap')
  await (await checkboxByLabel(page, 'Swap While Dragging')).check()
  const optionEnabled = await page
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
      )?.swapWhileDragging
    })
  expect(optionEnabled).toBe(true)

  // Use equal-sized items so the swap is valid at the destination.
  const first = page.locator('.gridster-item').nth(5)
  const second = page.locator('.gridster-item').nth(9)
  const [source, target] = await Promise.all([first.boundingBox(), second.boundingBox()])
  if (!source || !target) throw new Error('swap items did not render')

  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
  await page.mouse.down()
  await page.mouse.move(source.x + source.width / 2 + 5, source.y + source.height / 2)
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2)
  try {
    await expect
      .poll(async () =>
        (await gridItems(page)).filter((item: { id: number }) => [6, 10].includes(item.id)),
      )
      .toMatchObject([
        { id: 6, x: 4, y: 3 },
        { id: 10, x: 1, y: 2 },
      ])
  } finally {
    await page.mouse.up()
  }
})

test('Empty Cell page rejects then accepts external drops over occupied cells', async ({
  page,
}) => {
  await gotoRoute(page, '/empty-cell')
  await (await checkboxByLabel(page, 'click')).uncheck()
  await (await checkboxByLabel(page, 'context menu')).uncheck()
  await (await checkboxByLabel(page, 'drag')).uncheck()
  await expect(page.getByText('(no empty-cell event yet)')).toBeVisible()

  const occupied = await gridCellPoint(page, 0, 0)
  const initialCount = await page.locator('.gridster-item').count()
  await dispatchHtml5Drop(page, occupied)
  await expect(page.getByText('(no empty-cell event yet)')).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(initialCount)

  await (await checkboxByLabel(page, 'occupied cell drop')).check()
  await dispatchHtml5Drop(page, occupied)
  await expect(page.getByText(/drop \(0,0\)/)).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(initialCount + 1)
})

test('Empty Cell page clamps real drag-created areas with max cols and rows', async ({ page }) => {
  await gotoRoute(page, '/empty-cell')
  await (await checkboxByLabel(page, 'click')).uncheck()
  await (await checkboxByLabel(page, 'context menu')).uncheck()
  await (await checkboxByLabel(page, 'drop')).uncheck()
  await fillNumberByLabel(page, 'Drag Max Cols', '2')
  await fillNumberByLabel(page, 'Drag Max Rows', '2')

  const initialCount = await page.locator('.gridster-item').count()
  const start = await gridCellPoint(page, 5, 0)
  const end = await gridCellPoint(page, 9, 3)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(250)

  await expect(page.getByText(/drag \(5,0\)/)).toBeVisible()
  await expect(page.locator('.gridster-item')).toHaveCount(initialCount + 1)
  const added = await gridItems(page)
  expect(added.at(-1)).toMatchObject({ x: 5, y: 0, cols: 2, rows: 2 })
})

test('Multi Layer page allows same-position different-layer overlap during real drag', async ({
  page,
}) => {
  await gotoRoute(page, '/multi-layer')
  const before = await gridItems(page)
  const target = before.find((item: any) => item.id === 2)
  const source = page.locator('.gridster-item').nth(0)
  const sourceBox = await source.boundingBox()
  const targetBox = await page.locator('.gridster-item').nth(1).boundingBox()
  if (!sourceBox || !targetBox) {
    throw new Error('multi-layer source or target did not render')
  }

  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
    steps: 14,
  })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await gridItems(page)
  expect(after.find((item: any) => item.id === 1)).toMatchObject({
    x: target.x,
    y: target.y,
    layerIndex: 1,
  })
  expect(after.find((item: any) => item.id === 2)).toMatchObject(target)
})

test('Multi Layer page blocks same-position drag after disabling multi-layer', async ({ page }) => {
  await gotoRoute(page, '/multi-layer')
  await (await checkboxByLabel(page, 'Allow Multi Layer')).uncheck()
  await (await checkboxByLabel(page, 'Swap Items')).uncheck()
  const before = await gridItems(page)
  const sourceBefore = before.find((item: any) => item.id === 1)
  const source = page.locator('.gridster-item').nth(0)
  const sourceBox = await source.boundingBox()
  const targetBox = await page.locator('.gridster-item').nth(1).boundingBox()
  if (!sourceBox || !targetBox) {
    throw new Error('multi-layer source or target did not render')
  }

  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
    steps: 14,
  })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const after = await gridItems(page)
  expect(after.find((item: any) => item.id === 1)).toMatchObject(sourceBefore)
})

test('Multi Layer page front/back actions clamp layer index and z-index', async ({ page }) => {
  await gotoRoute(page, '/multi-layer')
  const first = page
    .getByText('Layer 1 (red bg)')
    .locator('xpath=ancestor::*[contains(@class, "gridster-item")][1]')
  await page.getByTestId('bring-item-1-front').dispatchEvent('mousedown')
  await page.getByTestId('bring-item-1-front').dispatchEvent('mousedown')
  await page.getByTestId('bring-item-1-front').dispatchEvent('mousedown')
  await page.waitForTimeout(150)
  let items = await gridItems(page)
  expect(items.find((item: any) => item.id === 1)).toMatchObject({ layerIndex: 3, $layerIndex: 3 })
  // Each layer reserves a second z-index for its moving item.
  await expect(first).toHaveCSS('z-index', String(2 + 3 * 2))

  await page.getByTestId('send-item-1-back').dispatchEvent('mousedown')
  await page.getByTestId('send-item-1-back').dispatchEvent('mousedown')
  await page.getByTestId('send-item-1-back').dispatchEvent('mousedown')
  await page.getByTestId('send-item-1-back').dispatchEvent('mousedown')
  await page.waitForTimeout(150)
  items = await gridItems(page)
  expect(items.find((item: any) => item.id === 1)).toMatchObject({ layerIndex: 0, $layerIndex: 0 })
  await expect(first).toHaveCSS('z-index', '2')
})
