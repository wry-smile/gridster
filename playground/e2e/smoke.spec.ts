import { expect, test } from 'playwright/test'
import { expectHealthyGrid, getGridMetrics, gotoRoute, routes } from './helpers'

test.describe('playground routes', () => {
  for (const route of routes) {
    test(`${route.title} renders expected surface`, async ({ page }) => {
      await gotoRoute(page, route.path)
      await expect(page.locator('h1')).toContainText(`vue3-gridster · ${route.title}`)

      if (route.grid) {
        await expectHealthyGrid(page)
      } else {
        expect(await getGridMetrics(page)).toBeNull()
      }
    })
  }

  test('Home initializes as mobile on a narrow first load', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoRoute(page, '/')

    await expect(page.locator('.gridster')).toHaveClass(/mobile/)
    const firstPosition = await page
      .locator('.gridster-item')
      .first()
      .evaluate((el) => getComputedStyle(el).position)
    expect(firstPosition).toBe('relative')

    const metrics = await getGridMetrics(page)
    expect(metrics?.gridRect.width).toBeGreaterThan(300)
    expect(metrics?.zeroSizedItems).toBe(0)
  })
})
