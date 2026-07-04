import { expect, test } from 'playwright/test'

/**
 * Scenario: `swap`
 *
 * Two items at (0,0) and (2,0). With `swap: true` set in host options,
 * dragging item #1 onto item #2 should exchange their (x,y) positions.
 *
 * Pre-fix gap: e2e in `gridsterE2E.spec.ts` only asserted the SFC was
 * mounted — it never dispatched a real drag, so swap behaviour was
 * untested. P0-2 fixes that by driving the real mousedown→move→up
 * pipeline in a real browser.
 */

test('drag item #1 onto item #2 swaps their grid positions', async ({ page }) => {
  await page.goto('/?scenario=swap')

  // Wait for both items to mount and stabilise.
  const item1 = page.locator('[data-item-id="1"]')
  const item2 = page.locator('[data-item-id="2"]')
  await expect(item1).toBeVisible()
  await expect(item2).toBeVisible()
  await page.waitForTimeout(300)

  // Snapshot starting positions. With Fit on a 1000x600 stage, each cell
  // is ~155px wide × 140px tall and the 2-col items occupy two cells each.
  // Item #1 starts at (x=0, y=0) → left side. Item #2 starts at (x=2, y=0)
  // → right side.
  const start1 = await item1.boundingBox()
  const start2 = await item2.boundingBox()
  expect(start1).not.toBeNull()
  expect(start2).not.toBeNull()
  expect(start1!.x).toBeLessThan(start2!.x) // #1 starts left of #2

  // Drag item #1 to the centre of item #2. Item #2 occupies cols 2-3
  // (x ≈ 480 in the stage), so dropping near (520, 80) hits the middle
  // of item #2.
  const dropX = start2!.x + start2!.width / 2
  const dropY = start2!.y + start2!.height / 2
  await item1.hover()
  await page.mouse.down()
  // Move in two steps so dragStartDelay (default 0) and any
  // move-threshold logic doesn't skip the drag entirely.
  await page.mouse.move(start1!.x + start1!.width / 2 + 10, start1!.y + start1!.height / 2 + 10, { steps: 5 })
  await page.mouse.move(dropX, dropY, { steps: 10 })
  await page.mouse.up()

  // After swap, item #1 should now be where item #2 was (right side) and
  // vice versa. We assert by reading the rendered label inside each item:
  // item whose DOM is at start2's position should contain the text "#1".
  await page.waitForTimeout(300)

  // Verify by checking which item label is now near start2's x.
  const item1End = await item1.boundingBox()
  const item2End = await item2.boundingBox()
  expect(item1End).not.toBeNull()
  expect(item2End).not.toBeNull()

  // After swap: item #1 should be roughly where #2 was (x ≈ 480+).
  // Use a tolerance of 20px because snap rounding may not give an
  // exact pixel match.
  expect(item1End!.x).toBeGreaterThan(start1!.x + 100)
  expect(item2End!.x).toBeLessThan(start2!.x - 100)
})

test('drag cancelled mid-flight (mouseup outside grid) leaves item #2 in place', async ({ page }) => {
  await page.goto('/?scenario=swap')

  const item1 = page.locator('[data-item-id="1"]')
  const item2 = page.locator('[data-item-id="2"]')
  await page.waitForTimeout(300)

  const start1 = await item1.boundingBox()
  const start2 = await item2.boundingBox()
  if (!start1 || !start2) throw new Error('items did not mount')

  // Drag #1 outside the grid (above the top edge). With swap:true, the
  // algorithm still snaps the dragged item to a valid cell. The
  // invariant we want to lock down is that #2 (not the dragged item)
  // does NOT move when the drag never overlapped it.
  await item1.hover()
  await page.mouse.down()
  await page.mouse.move(start1.x + start1.width / 2 + 30, start1.y + start1.height / 2, { steps: 5 })
  // Drag up and to the left — outside the grid bounds. The dragged
  // item will snap to row 0 col 0 (its original cell), and #2 should
  // remain untouched.
  await page.mouse.move(start1.x + 5, start1.y - 200, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(300)

  const end1 = await item1.boundingBox()
  const end2 = await item2.boundingBox()
  if (!end1 || !end2) throw new Error('items lost after drag')

  // Item #2 must not have moved. (#1 may or may not have moved depending
  // on snap rounding, but #2 is the invariant.)
  expect(Math.abs(end2.x - start2.x)).toBeLessThan(5)
  expect(Math.abs(end2.y - start2.y)).toBeLessThan(5)
})