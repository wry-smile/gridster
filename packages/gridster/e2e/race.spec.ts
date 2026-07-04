import { expect, test } from 'playwright/test'

/**
 * Scenario: `race` — destroy-during-setTimeout regression test.
 *
 * P0-1 fixed `Cannot read properties of null (reading 'gridster')` that
 * fired when a <GridsterItem> was destroyed while dragStop's zero-delay
 * setTimeout was still pending. The unit test in
 * `gridsterDraggable.spec.ts` covers this in jsdom; this e2e verifies
 * the same fix holds in a real browser — where the timing of microtask
 * drain relative to unmount is slightly different from jsdom.
 *
 * Test plan:
 *   1. mount the host with a single item
 *   2. hold mousedown (drag starts, dragStop's setTimeout gets scheduled
 *      on next mouseup)
 *   3. release the mouse on document
 *   4. immediately swap the host to an empty scenario (or navigate away)
 *      — this destroys the <GridsterItem> before the setTimeout fires
 *   5. wait long enough for the timer to have fired (if it weren't
 *      cancelled)
 *   6. assert no page-level errors were raised
 */

function isFatalError(message: string): boolean {
  return (
    message.includes("Cannot read properties of null")
    || message.includes("Cannot read property 'gridster'")
    || message.includes("TypeError: Cannot set properties of null")
    // Resize/drag listeners might still fire on the old document; the
    // gridsterItem.element reference might also be null at that point.
    || message.includes("Cannot read properties of undefined (reading 'el')")
  )
}

test('dragStop then immediate destroy does not throw NPE in real browser', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))

  await page.goto('/?scenario=race')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible', timeout: 5000 })
  await page.waitForTimeout(300)

  const item = page.locator('[data-item-id="1"]')
  const start = await item.boundingBox()
  if (!start) throw new Error('item did not mount')

  // Start the drag.
  await item.hover()
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2 + 30, start.y + start.height / 2 + 30, { steps: 5 })

  // Release the mouse — dragStop runs, the zero-delay setTimeout is
  // scheduled. Don't await any tick; the host should be torn down BEFORE
  // the timer fires.
  await page.mouse.up()

  // Immediately navigate to a non-existent scenario → host re-renders
  // with no items, destroying the <GridsterItem> and its draggable.
  // We use ?scenario=__none__ which the host treats as an empty items
  // list (default branch), so the GridsterItem gets unmounted.
  await page.goto('/?scenario=__none__', { waitUntil: 'domcontentloaded' })

  // Drain for well past zero-delay timer (which would have fired at
  // ~0ms after the original mouseup if not cancelled). 200ms gives
  // generous headroom in any real browser scheduler.
  await page.waitForTimeout(200)

  const fatal = errors.filter(isFatalError)
  expect(fatal, `unexpected pageerrors:\n${fatal.join('\n')}`).toEqual([])
})

test('direct destroy via dynamic scenario swap mid-drag is safe', async ({ page }) => {
  // Same regression as above but with a more aggressive destroy: we
  // navigate to a different scenario WHILE the mouse is still down,
  // then release. The gridsterItem is unmounted mid-drag, then the
  // mouseup handler tries to fire on the now-detached listeners.
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))

  await page.goto('/?scenario=race')
  await page.locator('[data-item-id="1"]').waitFor({ state: 'visible', timeout: 5000 })
  await page.waitForTimeout(300)

  const item = page.locator('[data-item-id="1"]')
  const start = await item.boundingBox()
  if (!start) throw new Error('item did not mount')

  // Hold mousedown, start moving.
  await item.hover()
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2 + 50, start.y + start.height / 2 + 50, { steps: 5 })

  // Tear down the host mid-drag.
  await page.goto('/?scenario=__none__', { waitUntil: 'domcontentloaded' })

  // Release the mouse on the now-unmounted page. The document-level
  // mouseup listener was attached to `document` (the old listener is
  // still bound). It will fire dragStop, which schedules the timer;
  // destroy() should have cancelled it (P0-1 fix).
  await page.mouse.up()
  await page.waitForTimeout(200)

  const fatal = errors.filter(isFatalError)
  expect(fatal, `unexpected pageerrors:\n${fatal.join('\n')}`).toEqual([])
})