import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'
import { checkboxByLabel, dragLocator, gotoRoute } from './helpers'

async function gridItems(page: Page) {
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
      return itemComponents.map((item: any) => {
        const rect = item.el.getBoundingClientRect()
        return {
          id: item.item().id,
          x: item.item().x,
          y: item.item().y,
          cols: item.item().cols,
          rows: item.item().rows,
          $x: item.$item().x,
          $y: item.$item().y,
          notPlaced: item.notPlaced,
          display: getComputedStyle(item.el).display,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        }
      })
    })
}

async function waitForMobile(page: Page, mobile: boolean) {
  const grid = page.locator('.gridster')
  if (mobile) {
    await expect(grid).toHaveClass(/mobile/)
  } else {
    await expect(grid).not.toHaveClass(/mobile/)
  }
  await page.waitForTimeout(250)
}

test('Drag page dropOverItems callback fires only when enabled during real drag', async ({
  page,
}) => {
  await gotoRoute(page, '/drag')
  await (await checkboxByLabel(page, 'Push Items')).uncheck()

  const source = page.locator('.gridster-item').nth(0)
  const target = page.locator('.gridster-item').nth(1)
  const sourceBox = await source.boundingBox()
  const targetBox = await target.boundingBox()
  if (!sourceBox || !targetBox) {
    throw new Error('dropOverItems source or target did not render')
  }

  await dragLocator(page, source, targetBox.x - sourceBox.x, targetBox.y - sourceBox.y)
  await page.mouse.up()
  await expect(page.getByText(/overlap:/)).not.toBeVisible()

  await gotoRoute(page, '/drag')
  await (await checkboxByLabel(page, 'Push Items')).uncheck()
  await (await checkboxByLabel(page, 'Allow Drop Over Items')).check()
  const enabledSource = page.locator('.gridster-item').nth(0)
  const enabledTarget = page.locator('.gridster-item').nth(1)
  const enabledSourceBox = await enabledSource.boundingBox()
  const enabledTargetBox = await enabledTarget.boundingBox()
  if (!enabledSourceBox || !enabledTargetBox) {
    throw new Error('enabled dropOverItems source or target did not render')
  }

  await dragLocator(
    page,
    enabledSource,
    enabledTargetBox.x - enabledSourceBox.x,
    enabledTargetBox.y - enabledSourceBox.y,
  )
  await page.mouse.up()
  await expect(page.getByText(/overlap: \d+ -> \d+/)).toBeVisible()
})

test('API page exercises resize and position facade methods from a Vue component ref', async ({
  page,
}) => {
  await gotoRoute(page, '/api')

  await page.getByRole('button', { name: 'Run position API' }).click()
  await expect(page.getByText('first 3,0; next 3,0; component 1')).toBeVisible()

  await page.getByRole('button', { name: 'Run resize API' }).click()
  await expect(page.getByText('resize columns 6')).toBeVisible()
  await expect(page.locator('.gridster-column')).toHaveCount(6)
})

test('Gridster reacts to external item mutation, dashboard replacement and conflict insertion', async ({
  page,
}) => {
  await gotoRoute(page, '/gridster')

  await page.getByRole('button', { name: 'Move first', exact: true }).click()
  let items = await gridItems(page)
  expect(items.find((item: any) => item.id === 1)).toMatchObject({
    x: 3,
    y: 2,
    cols: 2,
    rows: 1,
    $x: 3,
    $y: 2,
  })
  await expect(
    page.getByText(/hook:onItemChange: #1|change: #1 \(3,2\)|external-move: #1/),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Replace dashboard' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(2)
  await expect(page.getByText('Replacement #101')).toBeVisible()
  await expect(page.getByText('Replacement #102')).toBeVisible()
  items = await gridItems(page)
  expect(items.map((item: any) => item.id).sort()).toEqual([101, 102])

  await page.getByRole('button', { name: 'Reset' }).click()
  await page.getByRole('button', { name: 'Insert conflict' }).click()
  items = await gridItems(page)
  expect(items.find((item: any) => item.id === 201)).toMatchObject({
    notPlaced: true,
    display: 'none',
  })
})

test('Gridster can remove an item while a drag gesture is active', async ({ page }) => {
  await gotoRoute(page, '/gridster')
  const first = page.locator('.gridster-item').first()
  const box = await first.boundingBox()
  if (!box) {
    throw new Error('first gridster item did not render')
  }

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 4 })
  await page.getByRole('button', { name: 'Remove first', exact: true }).dispatchEvent('mousedown')
  await page.mouse.up()
  await expect(page.locator('.gridster-item')).toHaveCount(4)
  const items = await gridItems(page)
  expect(items.some((item: any) => item.id === 1)).toBe(false)
})

test('Home useBodyForBreakpoint switches mobile mode from body width instead of viewport width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 760 })
  await gotoRoute(page, '/')
  await waitForMobile(page, false)

  await page.evaluate(() => {
    document.body.style.width = '390px'
    document.body.style.minWidth = '390px'
    document.body.style.maxWidth = '390px'
  })
  await (await checkboxByLabel(page, 'Use Body Width as Breakpoint')).check()
  await page.evaluate(() => window.dispatchEvent(new Event('resize')))
  await waitForMobile(page, true)

  await page.evaluate(() => {
    document.body.style.width = ''
    document.body.style.minWidth = ''
    document.body.style.maxWidth = ''
  })
})

test('Misc keepFixedWidthInMobile controls mobile item width calculation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoRoute(page, '/misc')
  await waitForMobile(page, true)

  const first = page.locator('.gridster-item').first()
  const fluid = await first.boundingBox()
  if (!fluid) {
    throw new Error('fluid mobile item did not render')
  }
  expect(fluid.width).toBeGreaterThanOrEqual(320)

  await (await checkboxByLabel(page, 'keepFixedWidthInMobile')).check()
  await page.waitForTimeout(250)
  const fixed = await first.boundingBox()
  if (!fixed) {
    throw new Error('fixed-width mobile item vanished')
  }
  expect(fixed.width).toBeLessThan(fluid.width)
  expect(Math.round(fixed.width)).toBe(250)
})
