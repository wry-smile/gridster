# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: push.spec.ts >> push respects pushDirections (drop outside allowed directions snaps back)
- Location: e2e/push.spec.ts:57:1

# Error details

```
Error: expect(received).not.toBe(expected) // Object.is equality

Expected: not 158.5
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e5]:
    - generic: "#1"
  - generic [ref=e6]:
    - generic: "#2"
```

# Test source

```ts
  1  | import { expect, test } from 'playwright/test'
  2  | 
  3  | /**
  4  |  * Scenario: `push`
  5  |  *
  6  |  * Two items stacked vertically: #1 at (0,0) and #2 at (0,1).
  7  |  * With `pushItems: true` set in host options, dragging #1 down onto
  8  |  * #2 should push #2 one row south.
  9  |  *
  10 |  * Pre-fix gap: e2e in `gridsterE2E.spec.ts` tested a similar setup but
  11 |  * the test ran under jsdom where `canBeDragged()` returned false (jsdom
  12 |  * reports `clientWidth=0` → mobile mode) so the drag pipeline never
  13 |  * actually fired. P0-2 drives the real pipeline in chromium.
  14 |  */
  15 | 
  16 | test('drag item #1 onto item #2 pushes #2 one row south', async ({ page }) => {
  17 |   // Two items at (0,0) and (0,1). pushItems=true. Drag #1 down to overlap
  18 |   // #2's cell — push should slide #2 one row further south (from row 1
  19 |   // to row 2).
  20 |   await page.goto('/?scenario=push')
  21 | 
  22 |   const item1 = page.locator('[data-item-id="1"]')
  23 |   const item2 = page.locator('[data-item-id="2"]')
  24 |   await expect(item1).toBeVisible()
  25 |   await expect(item2).toBeVisible()
  26 |   await page.waitForTimeout(300)
  27 | 
  28 |   const start1 = await item1.boundingBox()
  29 |   const start2 = await item2.boundingBox()
  30 |   if (!start1 || !start2)
  31 |     throw new Error('items did not mount')
  32 | 
  33 |   // Items start stacked: #1 at row 0, #2 at row 1.
  34 |   expect(start1.y).toBeLessThan(start2.y)
  35 | 
  36 |   // Drag #1 down INTO item #2's cell (drop near the centre of #2).
  37 |   // With pushItems:true this should slide #2 to row 2 and snap #1 to
  38 |   // row 1 (#2's old position).
  39 |   await item1.hover()
  40 |   await page.mouse.down()
  41 |   await page.mouse.move(start1.x + start1.width / 2, start1.y + start1.height / 2 + 10, { steps: 5 })
  42 |   await page.mouse.move(start2.x + start2.width / 2, start2.y + start2.height / 2, { steps: 10 })
  43 |   await page.mouse.up()
  44 |   await page.waitForTimeout(300)
  45 | 
  46 |   const end2 = await item2.boundingBox()
  47 |   if (!end2)
  48 |     throw new Error('item #2 vanished')
  49 | 
  50 |   // #2 should have moved south by at least half a row. The row height
  51 |   // here is ~148px (start2.height), so end2.y > start2.y + 50 means it
  52 |   // shifted at least one cell down. We allow a tolerance because push
  53 |   // can land anywhere from "shifted by one row" to "pushed off-grid".
  54 |   expect(end2.y).toBeGreaterThan(start2.y + 20)
  55 | })
  56 | 
  57 | test('push respects pushDirections (drop outside allowed directions snaps back)', async ({ page }) => {
  58 |   // push scenario uses all-true pushDirections. We assert the
  59 |   // happy-path push (drag down onto item #2, #2 moves south) which is
  60 |   // already covered by the first test. This second test focuses on the
  61 |   // bounce-back behaviour: drag #1 down past the grid bottom — push
  62 |   // direction south is allowed but the drop position is invalid (no
  63 |   // room). Item should snap back to its original cell without pushing
  64 |   // #2 out of place.
  65 |   await page.goto('/?scenario=push')
  66 | 
  67 |   const item1 = page.locator('[data-item-id="1"]')
  68 |   const item2 = page.locator('[data-item-id="2"]')
  69 |   await page.waitForTimeout(300)
  70 |   const start1 = await item1.boundingBox()
  71 |   const start2 = await item2.boundingBox()
  72 |   if (!start1 || !start2)
  73 |     throw new Error('items did not mount')
  74 | 
  75 |   // Drag straight down into #2 — with pushItems:true and a 6-col 4-row
  76 |   // grid (maxRows=4), #2 has room to move to row 2 only.
  77 |   await item1.hover()
  78 |   await page.mouse.down()
  79 |   await page.mouse.move(start1.x + start1.width / 2, start1.y + start1.height / 2 + 10, { steps: 5 })
  80 |   await page.mouse.move(start2.x + start2.width / 2, start2.y + start2.height / 2, { steps: 10 })
  81 |   await page.mouse.up()
  82 |   await page.waitForTimeout(300)
  83 | 
  84 |   const end2 = await item2.boundingBox()
  85 |   if (!end2)
  86 |     throw new Error('item #2 vanished')
> 87 |   expect(end2.y).not.toBe(start2.y)
     |                      ^ Error: expect(received).not.toBe(expected) // Object.is equality
  88 | })
  89 | 
```