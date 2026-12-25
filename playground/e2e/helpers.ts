import type { Locator, Page } from 'playwright/test'
import { expect } from 'playwright/test'

export interface GridMetrics {
  gridClass: string
  gridRect: { x: number; y: number; width: number; height: number; right: number; bottom: number }
  itemCount: number
  zeroSizedItems: number
  offX: number
  offY: number
}

export const routes = [
  { path: '/', title: 'Home', grid: true },
  { path: '/gridster', title: 'Gridster', grid: true },
  { path: '/api', title: 'API', grid: true },
  { path: '/compact', title: 'Compact', grid: true },
  { path: '/display-grid', title: 'Display Grid', grid: true },
  { path: '/drag', title: 'Drag', grid: true },
  { path: '/dynamic-widgets', title: 'Dynamic Widgets', grid: true },
  { path: '/empty-cell', title: 'Empty Cell', grid: true },
  { path: '/grid-events', title: 'Grid Events', grid: true },
  { path: '/grid-margins', title: 'Grid Margins', grid: true },
  { path: '/grid-sizes', title: 'Grid Sizes', grid: true },
  { path: '/grid-types', title: 'Grid Types', grid: true },
  { path: '/items', title: 'Items', grid: true },
  { path: '/track-by', title: 'Track By', grid: true },
  { path: '/push', title: 'Push', grid: true },
  { path: '/resize', title: 'Resize', grid: true },
  { path: '/swap', title: 'Swap', grid: true },
  { path: '/multi-layer', title: 'Multi Layer', grid: true },
  { path: '/misc', title: 'Misc', grid: true },
  { path: '/rtl', title: 'RTL', grid: true },
]

export async function gotoRoute(page: Page, path: string) {
  await page.goto(`/#${path}`)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForTimeout(250)
}

export async function getGridMetrics(page: Page): Promise<GridMetrics | null> {
  return await page.evaluate(() => {
    const grid = document.querySelector('.gridster')
    if (!grid) {
      return null
    }
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect()
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        width: Math.round(r.width),
        height: Math.round(r.height),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
      }
    }
    const gridRect = rect(grid)
    const items = [...grid.querySelectorAll('.gridster-item')].map((item) => {
      const itemRect = rect(item)
      return {
        itemRect,
        hasSize: itemRect.width > 0 && itemRect.height > 0,
        insideX: itemRect.x >= gridRect.x - 2 && itemRect.right <= gridRect.right + 2,
        insideY: itemRect.y >= gridRect.y - 2 && itemRect.bottom <= gridRect.bottom + 2,
      }
    })

    return {
      gridClass: grid.className,
      gridRect,
      itemCount: items.length,
      zeroSizedItems: items.filter((i) => !i.hasSize).length,
      offX: items.filter((i) => !i.insideX).length,
      offY: items.filter((i) => !i.insideY).length,
    }
  })
}

export async function expectHealthyGrid(page: Page) {
  const metrics = await getGridMetrics(page)
  expect(metrics).not.toBeNull()
  expect(metrics!.gridRect.width).toBeGreaterThan(0)
  expect(metrics!.gridRect.height).toBeGreaterThan(0)
  expect(metrics!.itemCount).toBeGreaterThan(0)
  expect(metrics!.zeroSizedItems).toBe(0)
  expect(metrics!.offX).toBeLessThanOrEqual(8)
}

function exactText(text: string) {
  return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i')
}

function labeledControl(page: Page, label: string, selector: string): Locator {
  return page
    .locator('label')
    .filter({ has: page.locator('span').filter({ hasText: exactText(label) }) })
    .locator(selector)
}

function checkboxControl(page: Page, label: string): Locator {
  return page
    .locator('label')
    .filter({ hasText: exactText(label) })
    .locator('input[type="checkbox"]')
}

export async function selectByLabel(page: Page, label: string, value: string) {
  const input = labeledControl(page, label, 'select')
  await expect(input).toHaveCount(1)
  await input.selectOption(value)
  await page.waitForTimeout(150)
}

export async function fillNumberByLabel(page: Page, label: string, value: string) {
  const input = labeledControl(page, label, 'input')
  await expect(input).toHaveCount(1)
  await input.fill(value)
  await input.dispatchEvent('change')
  await page.waitForTimeout(150)
}

export async function checkboxByLabel(page: Page, label: string): Promise<Locator> {
  const input = checkboxControl(page, label)
  await expect(input).toHaveCount(1)
  return input
}

export async function firstItemBox(page: Page) {
  const item = page.locator('.gridster-item').first()
  const box = await item.boundingBox()
  if (!box) {
    throw new Error('first gridster item did not render')
  }
  return { item, box }
}

export async function dragLocator(page: Page, locator: Locator, deltaX: number, deltaY: number) {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('locator did not render')
  }
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + deltaX, y + deltaY, { steps: 12 })
}

export function parseTranslateX(value: string): number {
  const match = value.match(/translateX\((-?\d+(?:\.\d+)?)px\)/)
  if (!match) {
    throw new Error(`unexpected transform: ${value}`)
  }
  return Number(match[1])
}

export async function findEmptyGridPoint(page: Page): Promise<{ x: number; y: number }> {
  return await page.evaluate(() => {
    const grid = document.querySelector('.gridster')
    if (!grid) {
      throw new Error('grid did not render')
    }

    const gridRect = grid.getBoundingClientRect()
    const itemRects = [...grid.querySelectorAll('.gridster-item')].map((item) =>
      item.getBoundingClientRect(),
    )
    const isEmpty = (x: number, y: number) =>
      itemRects.every((rect) => x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)

    for (let row = 1; row <= 8; row++) {
      for (let col = 1; col <= 8; col++) {
        const x = gridRect.left + (gridRect.width * col) / 9
        const y = gridRect.top + (gridRect.height * row) / 9
        if (isEmpty(x, y)) {
          return { x, y }
        }
      }
    }

    throw new Error('no empty grid point found')
  })
}

export async function gridCellPoint(
  page: Page,
  x: number,
  y: number,
): Promise<{ x: number; y: number }> {
  return await page.evaluate(
    ({ cellX, cellY }) => {
      const grid = document.querySelector('.gridster')
      if (!grid) {
        throw new Error('grid did not render')
      }
      const rect = grid.getBoundingClientRect()
      const item = grid.querySelector('.gridster-item') as
        | (HTMLElement & {
            __vueParentComponent?: {
              provides?: Record<PropertyKey, any>
            }
          })
        | null
      const provides = item?.__vueParentComponent?.provides
      const gridsterSymbol = provides
        ? Reflect.ownKeys(provides).find(
            (key) =>
              typeof key === 'symbol' &&
              ['GridsterStore', 'Gridster'].includes(key.description ?? ''),
          )
        : undefined
      const gridster = gridsterSymbol ? provides?.[gridsterSymbol] : undefined
      const gridRenderer = gridster?.gridRenderer ?? gridster?.modules?.gridRenderer
      if (
        gridster &&
        gridRenderer &&
        Number.isFinite(Number(gridster.curColWidth)) &&
        Number.isFinite(Number(gridster.curRowHeight))
      ) {
        const options =
          gridster.$options?.() ??
          gridster.config?.$options?.() ??
          gridster.getOptionsStrict?.() ??
          {}
        const margin = Number(options.margin) || 0
        const leftMargin = gridRenderer.getLeftMargin()
        const topMargin = gridRenderer.getTopMargin()
        const colWidth = Number(gridster.curColWidth)
        const rowHeight = Number(gridster.curRowHeight)
        return {
          x: rect.left + leftMargin + cellX * colWidth + Math.max(1, (colWidth - margin) / 2),
          y: rect.top + topMargin + cellY * rowHeight + Math.max(1, (rowHeight - margin) / 2),
        }
      }

      const styles = getComputedStyle(grid)
      const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0
      const paddingTop = Number.parseFloat(styles.paddingTop) || 0
      const firstColumn = grid.querySelector('.gridster-column') as HTMLElement | null
      const firstRow = grid.querySelector('.gridster-row') as HTMLElement | null
      const columnWidth = firstColumn
        ? firstColumn.getBoundingClientRect().width + 10
        : (rect.width - paddingLeft * 2) / 6
      const rowHeight = firstRow
        ? firstRow.getBoundingClientRect().height + 10
        : (rect.height - paddingTop * 2) / 4
      return {
        x: rect.left + paddingLeft + cellX * columnWidth + columnWidth / 2,
        y: rect.top + paddingTop + cellY * rowHeight + rowHeight / 2,
      }
    },
    { cellX: x, cellY: y },
  )
}
