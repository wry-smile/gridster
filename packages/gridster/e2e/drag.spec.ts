import { expect, test } from 'playwright/test'

interface GridsterSnapshot {
  dragInProgress: boolean
  mobile: boolean
}

interface ItemSnapshot {
  id: number
  x: number
  y: number
  cols: number
  rows: number
}

async function getGridster(page: import('playwright/test').Page): Promise<GridsterSnapshot | null> {
  return await page.evaluate(() => {
    const item = document.querySelector('.gridster-item')
    const v = item && (item as unknown as { __vueParentComponent?: { provides?: Record<symbol, unknown> } }).__vueParentComponent
    if (!v?.provides) {
      return null
    }
    for (const s of Object.getOwnPropertySymbols(v.provides)) {
      if (String(s).includes('GridsterStore')) {
        const g = v.provides[s] as { dragInProgress: boolean, mobile: boolean } | undefined
        if (!g) {
          return null
        }
        return { dragInProgress: g.dragInProgress, mobile: g.mobile }
      }
    }
    return null
  })
}

async function dragItem(page: import('playwright/test').Page, selector: string, deltaX: number, deltaY: number) {
  const item = page.locator(selector)
  const box = await item.boundingBox()
  if (!box) {
    throw new Error(`${selector} did not render`)
  }

  const startX = box.x + box.width / 2
  const startY = box.y + box.height / 2
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX + deltaX, startY + deltaY, { steps: 12 })
}

async function resizeItem(page: import('playwright/test').Page, selector: string, deltaX: number, deltaY: number) {
  const item = page.locator(selector)
  const box = await item.boundingBox()
  if (!box) {
    throw new Error(`${selector} did not render`)
  }

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const handle = item.locator('.handle-se')
  const handleBox = await handle.boundingBox()
  if (!handleBox) {
    throw new Error(`${selector} resize handle did not render`)
  }
  const startX = handleBox.x + handleBox.width / 2
  const startY = handleBox.y + handleBox.height / 2
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX + deltaX, startY + deltaY, { steps: 12 })
  await page.mouse.up()
}

function parseTranslateX(value: string): number {
  const match = value.match(/translateX\((-?\d+(?:\.\d+)?)px\)/)
  if (!match) {
    throw new Error(`unexpected transform: ${value}`)
  }
  return Number(match[1])
}

function expectLtrColumns(columns: string[]) {
  const positions = columns.map(parseTranslateX)
  expect(positions[0]).toBe(0)
  for (let i = 1; i < positions.length; i++) {
    expect(positions[i]).toBeGreaterThan(positions[i - 1])
    expect(positions[i]).toBeGreaterThan(0)
  }
}

async function getItems(page: import('playwright/test').Page): Promise<ItemSnapshot[]> {
  return JSON.parse(await page.locator('.e2e-stage').getAttribute('data-items') ?? '[]') as ItemSnapshot[]
}

test('real mouse drag flips dragInProgress and moves the item', async ({ page }) => {
  await page.goto('/?scenario=drag')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  const before = await getGridster(page)
  expect(before).toEqual({ dragInProgress: false, mobile: false })
  const itemsBefore = await getItems(page)
  const firstBefore = itemsBefore.find(item => item.id === 1)
  expect(firstBefore).toMatchObject({ x: 0, y: 0 })

  const item = page.locator('[data-item-id="1"]')
  const start = await item.boundingBox()
  if (!start) {
    throw new Error('item did not mount')
  }

  await dragItem(page, '[data-item-id="1"]', 180, 120)

  const mid = await getGridster(page)
  expect(mid).toEqual({ dragInProgress: true, mobile: false })
  await expect(item).toHaveClass(/gridster-item-moving/)

  await page.mouse.up()
  await page.waitForTimeout(400)

  const after = await getGridster(page)
  expect(after).toEqual({ dragInProgress: false, mobile: false })
  const itemsAfter = await getItems(page)
  const firstAfter = itemsAfter.find(item => item.id === 1)
  expect(firstAfter).toBeTruthy()
  expect(Math.abs((firstAfter?.x ?? 0) - (firstBefore?.x ?? 0)) + Math.abs((firstAfter?.y ?? 0) - (firstBefore?.y ?? 0))).toBeGreaterThan(0)

  const end = await item.boundingBox()
  if (!end) {
    throw new Error('item vanished after drag')
  }
  expect(Math.abs(end.x - start.x) + Math.abs(end.y - start.y)).toBeGreaterThan(5)
})

test('mobile initializes from the first layout pass on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?scenario=mobile')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  await expect(page.locator('.gridster')).toHaveClass(/mobile/)
  const firstItemPosition = await page.locator('[data-item-id="1"]').evaluate(el => getComputedStyle(el).position)
  expect(firstItemPosition).toBe('relative')

  const gridster = await getGridster(page)
  expect(gridster?.mobile).toBe(true)
})

test('real mouse resize writes item size changes back to external items', async ({ page }) => {
  await page.goto('/?scenario=resize')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  const beforeItems = await getItems(page)
  const firstBefore = beforeItems.find(item => item.id === 1)
  expect(firstBefore).toMatchObject({ cols: 1, rows: 1 })

  await resizeItem(page, '[data-item-id="1"]', 170, 120)
  await page.waitForTimeout(400)

  const afterItems = await getItems(page)
  const firstAfter = afterItems.find(item => item.id === 1)
  expect(firstAfter).toBeTruthy()
  expect(Math.abs((firstAfter?.cols ?? 0) - (firstBefore?.cols ?? 0)) + Math.abs((firstAfter?.rows ?? 0) - (firstBefore?.rows ?? 0))).toBeGreaterThan(0)
})

test('RTL to LTR keeps grid lines positive during the first real drag', async ({ page }) => {
  await page.goto('/?scenario=rtl-ltr')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  await page.getByTestId('set-ltr').click()
  await page.waitForTimeout(300)

  await expect(page.locator('.gridster')).toHaveClass(/display-grid/)
  const beforeColumns = await page.locator('.gridster-column').evaluateAll(columns => columns.slice(0, 4).map(el => (el as HTMLElement).style.transform))
  expectLtrColumns(beforeColumns)

  await dragItem(page, '[data-item-id="1"]', 180, 120)

  const midColumns = await page.locator('.gridster-column').evaluateAll(columns => columns.slice(0, 4).map(el => (el as HTMLElement).style.transform))
  expect(midColumns).toEqual(beforeColumns)

  const gridster = await getGridster(page)
  expect(gridster?.dragInProgress).toBe(true)
  await page.mouse.up()
})

test('outer margins stay balanced after dragging to grow columns', async ({ page }) => {
  await page.goto('/?scenario=margin-grow')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  const beforePadding = await page.locator('.gridster').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      left: style.paddingLeft,
      right: style.paddingRight,
    }
  })
  expect(beforePadding).toEqual({ left: '10px', right: '10px' })

  const itemsBefore = await getItems(page)
  expect(itemsBefore.find(item => item.id === 1)?.x).toBe(3)

  await dragItem(page, '[data-item-id="1"]', 260, 0)
  await page.mouse.up()
  await page.waitForTimeout(400)

  const itemsAfter = await getItems(page)
  const firstAfter = itemsAfter.find(item => item.id === 1)
  expect(firstAfter?.x).toBeGreaterThan(3)

  const after = await page.locator('.gridster').evaluate((el) => {
    const style = getComputedStyle(el)
    const gridRect = el.getBoundingClientRect()
    const firstItem = el.querySelector<HTMLElement>('.gridster-item')
    const firstColumn = el.querySelector<HTMLElement>('.gridster-column')
    const rightMost = Array.from(el.querySelectorAll<HTMLElement>('.gridster-item')).reduce<HTMLElement | null>((current, item) => {
      if (!current) {
        return item
      }
      return item.getBoundingClientRect().right > current.getBoundingClientRect().right ? item : current
    }, null)
    const rightMostStyle = rightMost ? getComputedStyle(rightMost) : null
    return {
      scrollLeft: el.scrollLeft,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      rightMostMarginRight: rightMostStyle?.marginRight,
      leftEdge: gridRect.left,
      firstItemLeft: firstItem ? firstItem.getBoundingClientRect().left - gridRect.left : null,
      firstColumnLeft: firstColumn ? firstColumn.getBoundingClientRect().left - gridRect.left : null,
      firstItemRight: rightMost?.getBoundingClientRect().right,
      rightEdge: gridRect.right,
    }
  })

  expect(after.scrollLeft).toBe(0)
  expect(after.paddingLeft).toBe('10px')
  expect(after.paddingRight).toBe('10px')
  expect(after.rightMostMarginRight).toBe('10px')
  expect(after.firstItemLeft ?? 0).toBeGreaterThanOrEqual(9)
  expect(after.firstColumnLeft ?? 0).toBeGreaterThanOrEqual(9)
  expect(after.firstItemRight ?? 0).toBeLessThanOrEqual((after.rightEdge ?? 0) - 9)
})

test('public API actions sync controlled items and object options in the browser', async ({ page }) => {
  await page.goto('/?scenario=public-api')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible' })
  await page.waitForTimeout(300)

  expect(await getItems(page)).toEqual([
    expect.objectContaining({ id: 1, x: 0, y: 0, cols: 1, rows: 1 }),
  ])
  await expect(page.locator('.gridster')).toHaveClass(/display-grid/)

  await page.getByTestId('api-add').dispatchEvent('click')
  await page.waitForTimeout(200)
  expect(await getItems(page)).toEqual([
    expect.objectContaining({ id: 1 }),
    expect.objectContaining({ id: 2, x: 1, y: 0 }),
  ])
  await expect(page.locator('[data-item-id="2"]')).toBeVisible()

  await page.getByTestId('api-grow').dispatchEvent('click')
  await page.waitForTimeout(300)
  const grownItems = await getItems(page)
  expect(grownItems.find(item => item.id === 1)).toMatchObject({ cols: 2, rows: 2 })
  expect(grownItems.find(item => item.id === 2)?.x).toBeGreaterThanOrEqual(2)

  await page.getByTestId('api-hide-grid').dispatchEvent('click')
  await page.waitForTimeout(100)
  await expect(page.locator('.gridster')).not.toHaveClass(/display-grid/)
  await expect(page.locator('.gridster-column').first()).not.toBeVisible()

  await page.getByTestId('api-remove').dispatchEvent('click')
  await page.waitForTimeout(200)
  expect(await getItems(page)).toEqual([
    expect.objectContaining({ id: 1 }),
  ])
  await expect(page.locator('[data-item-id="2"]')).toHaveCount(0)
})
