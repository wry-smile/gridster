import { expect, test } from 'playwright/test'
import {
  checkboxByLabel,
  expectHealthyGrid,
  fillNumberByLabel,
  gotoRoute,
  selectByLabel,
} from './helpers'

test('API search filters entries and empty state', async ({ page }) => {
  await gotoRoute(page, '/api')
  const search = page.locator('input[type="search"]')

  await search.fill('pushResizeItems')
  await expect(page.getByText('1 match')).toBeVisible()
  await expect(page.getByText('pushResizeItems')).toBeVisible()

  await search.fill('definitely-not-an-api-entry')
  await expect(page.getByText('No API entries match')).toBeVisible()
})

test('Home controls update grid type, grid visibility, margin and item count', async ({ page }) => {
  await gotoRoute(page, '/')
  await expectHealthyGrid(page)

  await selectByLabel(page, 'Grid Type', 'fixed')
  await expect(page.locator('.gridster')).toHaveClass(/fixed/)

  await selectByLabel(page, 'Display grid lines', 'none')
  await expect(page.locator('.gridster')).not.toHaveClass(/display-grid/)

  await fillNumberByLabel(page, 'Margin', '24')
  await expect(page.locator('.gridster')).toHaveCSS('padding-left', '24px')

  const before = await page.locator('.gridster-item').count()
  await page.getByRole('button', { name: 'Add widget' }).click()
  await expect(page.locator('.gridster-item')).toHaveCount(before + 1)
})

test('Compact select keeps dashboard healthy across compact modes', async ({ page }) => {
  await gotoRoute(page, '/compact')
  await selectByLabel(page, 'Compact Type', 'compactUp')
  await expectHealthyGrid(page)
  await selectByLabel(page, 'Compact Type', 'compactGrid')
  await expectHealthyGrid(page)
})

test('Display Grid select maps to display-grid class', async ({ page }) => {
  await gotoRoute(page, '/display-grid')
  await expect(page.locator('.gridster')).toHaveClass(/display-grid/)

  await selectByLabel(page, 'Display grid lines', 'none')
  await expect(page.locator('.gridster')).not.toHaveClass(/display-grid/)

  await selectByLabel(page, 'Display grid lines', 'always')
  await expect(page.locator('.gridster')).toHaveClass(/display-grid/)
})

test('Grid Margins inputs update container padding', async ({ page }) => {
  await gotoRoute(page, '/grid-margins')
  await fillNumberByLabel(page, 'margin', '18')
  await expect(page.locator('.gridster')).toHaveCSS('padding-left', '18px')

  const outer = await checkboxByLabel(page, 'Outer Margin')
  await outer.uncheck()
  await expect(page.locator('.gridster')).toHaveCSS('padding-left', '0px')

  await outer.check()
  await fillNumberByLabel(page, 'outerMarginLeft', '32')
  await expect(page.locator('.gridster')).toHaveCSS('padding-left', '32px')
})

test('Grid Sizes inputs change grid line counts', async ({ page }) => {
  await gotoRoute(page, '/grid-sizes')
  await fillNumberByLabel(page, 'minCols', '8')
  await fillNumberByLabel(page, 'maxCols', '8')
  await expect(page.locator('.gridster-column')).toHaveCount(8)

  await fillNumberByLabel(page, 'minRows', '6')
  await fillNumberByLabel(page, 'maxRows', '6')
  await expect(page.locator('.gridster-row')).toHaveCount(6)
})

test('Grid Types select maps each sizing mode to its scroll axis', async ({ page }) => {
  await gotoRoute(page, '/grid-types')
  for (const type of [
    'scrollVertical',
    'scrollHorizontal',
    'fixed',
    'verticalFixed',
    'horizontalFixed',
    'fit',
  ]) {
    await selectByLabel(page, 'gridType', type)
    const classes: Record<string, string> = {
      verticalFixed: 'scrollVertical',
      horizontalFixed: 'scrollHorizontal',
    }
    await expect(page.locator('.gridster')).toHaveClass(new RegExp(classes[type] ?? type))
  }
})

test('Resize handle toggles update rendered handlers', async ({ page }) => {
  await gotoRoute(page, '/resize')
  await expect(page.locator('.handle-se')).not.toHaveCount(0)

  await (await checkboxByLabel(page, 'se')).uncheck()
  await expect(page.locator('.handle-se')).toHaveCount(0)

  await (await checkboxByLabel(page, 'Resize Items')).uncheck()
  await expect(page.locator('.gridster-item-resizable-handler')).toHaveCount(0)
})
