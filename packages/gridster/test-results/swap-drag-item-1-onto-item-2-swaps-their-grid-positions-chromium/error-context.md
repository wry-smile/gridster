# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: swap.spec.ts >> drag item #1 onto item #2 swaps their grid positions
- Location: e2e/swap.spec.ts:15:1

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 380
Received:   480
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
  1   | import { expect, test } from 'playwright/test'
  2   | 
  3   | /**
  4   |  * Scenario: `swap`
  5   |  *
  6   |  * Two items at (0,0) and (2,0). With `swap: true` set in host options,
  7   |  * dragging item #1 onto item #2 should exchange their (x,y) positions.
  8   |  *
  9   |  * Pre-fix gap: e2e in `gridsterE2E.spec.ts` only asserted the SFC was
  10  |  * mounted — it never dispatched a real drag, so swap behaviour was
  11  |  * untested. P0-2 fixes that by driving the real mousedown→move→up
  12  |  * pipeline in a real browser.
  13  |  */
  14  | 
  15  | test('drag item #1 onto item #2 swaps their grid positions', async ({ page }) => {
  16  |   await page.goto('/?scenario=swap')
  17  | 
  18  |   // Wait for both items to mount and stabilise.
  19  |   const item1 = page.locator('[data-item-id="1"]')
  20  |   const item2 = page.locator('[data-item-id="2"]')
  21  |   await expect(item1).toBeVisible()
  22  |   await expect(item2).toBeVisible()
  23  |   await page.waitForTimeout(300)
  24  | 
  25  |   // Snapshot starting positions. With Fit on a 1000x600 stage, each cell
  26  |   // is ~155px wide × 140px tall and the 2-col items occupy two cells each.
  27  |   // Item #1 starts at (x=0, y=0) → left side. Item #2 starts at (x=2, y=0)
  28  |   // → right side.
  29  |   const start1 = await item1.boundingBox()
  30  |   const start2 = await item2.boundingBox()
  31  |   expect(start1).not.toBeNull()
  32  |   expect(start2).not.toBeNull()
  33  |   expect(start1!.x).toBeLessThan(start2!.x) // #1 starts left of #2
  34  | 
  35  |   // Drag item #1 to the centre of item #2. Item #2 occupies cols 2-3
  36  |   // (x ≈ 480 in the stage), so dropping near (520, 80) hits the middle
  37  |   // of item #2.
  38  |   const dropX = start2!.x + start2!.width / 2
  39  |   const dropY = start2!.y + start2!.height / 2
  40  |   await item1.hover()
  41  |   await page.mouse.down()
  42  |   // Move in two steps so dragStartDelay (default 0) and any
  43  |   // move-threshold logic doesn't skip the drag entirely.
  44  |   await page.mouse.move(start1!.x + start1!.width / 2 + 10, start1!.y + start1!.height / 2 + 10, { steps: 5 })
  45  |   await page.mouse.move(dropX, dropY, { steps: 10 })
  46  |   await page.mouse.up()
  47  | 
  48  |   // After swap, item #1 should now be where item #2 was (right side) and
  49  |   // vice versa. We assert by reading the rendered label inside each item:
  50  |   // item whose DOM is at start2's position should contain the text "#1".
  51  |   await page.waitForTimeout(300)
  52  | 
  53  |   // Verify by checking which item label is now near start2's x.
  54  |   const item1End = await item1.boundingBox()
  55  |   const item2End = await item2.boundingBox()
  56  |   expect(item1End).not.toBeNull()
  57  |   expect(item2End).not.toBeNull()
  58  | 
  59  |   // After swap: item #1 should be roughly where #2 was (x ≈ 480+).
  60  |   // Use a tolerance of 20px because snap rounding may not give an
  61  |   // exact pixel match.
  62  |   expect(item1End!.x).toBeGreaterThan(start1!.x + 100)
> 63  |   expect(item2End!.x).toBeLessThan(start2!.x - 100)
      |                       ^ Error: expect(received).toBeLessThan(expected)
  64  | })
  65  | 
  66  | test('drag cancelled mid-flight (mouseup outside grid) leaves item #2 in place', async ({ page }) => {
  67  |   await page.goto('/?scenario=swap')
  68  | 
  69  |   const item1 = page.locator('[data-item-id="1"]')
  70  |   const item2 = page.locator('[data-item-id="2"]')
  71  |   await page.waitForTimeout(300)
  72  | 
  73  |   const start1 = await item1.boundingBox()
  74  |   const start2 = await item2.boundingBox()
  75  |   if (!start1 || !start2)
  76  |     throw new Error('items did not mount')
  77  | 
  78  |   // Drag #1 outside the grid (above the top edge). With swap:true, the
  79  |   // algorithm still snaps the dragged item to a valid cell. The
  80  |   // invariant we want to lock down is that #2 (not the dragged item)
  81  |   // does NOT move when the drag never overlapped it.
  82  |   await item1.hover()
  83  |   await page.mouse.down()
  84  |   await page.mouse.move(start1.x + start1.width / 2 + 30, start1.y + start1.height / 2, { steps: 5 })
  85  |   // Drag up and to the left — outside the grid bounds. The dragged
  86  |   // item will snap to row 0 col 0 (its original cell), and #2 should
  87  |   // remain untouched.
  88  |   await page.mouse.move(start1.x + 5, start1.y - 200, { steps: 10 })
  89  |   await page.mouse.up()
  90  |   await page.waitForTimeout(300)
  91  | 
  92  |   const end1 = await item1.boundingBox()
  93  |   const end2 = await item2.boundingBox()
  94  |   if (!end1 || !end2)
  95  |     throw new Error('items lost after drag')
  96  | 
  97  |   // Item #2 must not have moved. (#1 may or may not have moved depending
  98  |   // on snap rounding, but #2 is the invariant.)
  99  |   expect(Math.abs(end2.x - start2.x)).toBeLessThan(5)
  100 |   expect(Math.abs(end2.y - start2.y)).toBeLessThan(5)
  101 | })
  102 | 
```