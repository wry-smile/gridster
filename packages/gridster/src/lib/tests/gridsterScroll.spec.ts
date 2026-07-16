import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelScroll, scroll } from '../composables/layout/useGridsterScroll'
import { DirTypes } from '../config/gridsterConfig'

afterEach(() => {
  cancelScroll()
  vi.useRealTimers()
})

function makeGridster(options = {}) {
  const el = document.createElement('div')
  Object.defineProperties(el, {
    offsetWidth: { configurable: true, value: 300 },
    offsetHeight: { configurable: true, value: 200 },
    scrollWidth: { configurable: true, value: 900 },
    scrollHeight: { configurable: true, value: 900 },
  })
  el.scrollLeft = 0
  el.scrollTop = 0

  const gridster = {
    el,
    curColWidth: 100,
    curRowHeight: 100,
    $options: vi.fn(() => ({
      maxCols: 10,
      maxRows: 10,
      margin: 0,
      scrollSensitivity: 30,
      scrollSpeed: 40,
      disableScrollHorizontal: false,
      disableScrollVertical: false,
      dirType: DirTypes.LTR,
      ...options,
    })),
  }
  ;(gridster as any).config = { $options: gridster.$options }
  return gridster
}

describe('gridsterScroll service', () => {
  it('scrolls down when an item is moved near the lower edge', () => {
    vi.useFakeTimers()
    const gridster = makeGridster()
    const calculateItemPosition = vi.fn()
    const lastMouse = { clientX: 100, clientY: 190 }

    scroll(
      gridster as never,
      20,
      180,
      100,
      50,
      new MouseEvent('mousemove', { clientX: 100, clientY: 190 }),
      lastMouse,
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollTop).toBeGreaterThan(0)
    expect(calculateItemPosition).toHaveBeenCalled()
  })

  it('does not scroll vertically when vertical scrolling is disabled', () => {
    vi.useFakeTimers()
    const gridster = makeGridster({ disableScrollVertical: true })
    const calculateItemPosition = vi.fn()

    scroll(
      gridster as never,
      20,
      180,
      100,
      50,
      new MouseEvent('mousemove', { clientX: 100, clientY: 190 }),
      { clientX: 100, clientY: 190 },
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollTop).toBe(0)
    expect(calculateItemPosition).not.toHaveBeenCalled()
  })

  it('does not scroll south during resize when the resize event does not allow south movement', () => {
    vi.useFakeTimers()
    const gridster = makeGridster()
    const calculateItemPosition = vi.fn()

    scroll(
      gridster as never,
      20,
      180,
      100,
      50,
      new MouseEvent('mousemove', { clientX: 100, clientY: 190 }),
      { clientX: 100, clientY: 190 },
      calculateItemPosition,
      true,
      { north: true, south: false, east: true, west: true },
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollTop).toBe(0)
    expect(calculateItemPosition).not.toHaveBeenCalled()
  })

  it('uses reversed horizontal scroll deltas for RTL grids', () => {
    vi.useFakeTimers()
    const gridster = makeGridster({ dirType: DirTypes.RTL })
    const calculateItemPosition = vi.fn()

    scroll(
      gridster as never,
      260,
      20,
      60,
      60,
      new MouseEvent('mousemove', { clientX: 290, clientY: 80 }),
      { clientX: 290, clientY: 80 },
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollLeft).toBeLessThan(0)
    expect(calculateItemPosition).toHaveBeenCalled()
  })

  it('scrolls north and west when an item moves near the upper-left visible edge', () => {
    vi.useFakeTimers()
    const gridster = makeGridster()
    gridster.el.scrollTop = 120
    gridster.el.scrollLeft = 120
    const calculateItemPosition = vi.fn()

    scroll(
      gridster as never,
      125,
      125,
      60,
      60,
      new MouseEvent('mousemove', { clientX: 10, clientY: 10 }),
      { clientX: 10, clientY: 10 },
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollTop).toBeLessThan(120)
    expect(gridster.el.scrollLeft).toBeLessThan(120)
    expect(calculateItemPosition).toHaveBeenCalled()
  })

  it('does not scroll west or east during resize when that resize direction is disabled', () => {
    vi.useFakeTimers()
    const westGridster = makeGridster()
    westGridster.el.scrollLeft = 120
    const westPosition = vi.fn()

    scroll(
      westGridster as never,
      125,
      20,
      60,
      60,
      new MouseEvent('mousemove', { clientX: 10, clientY: 80 }),
      { clientX: 10, clientY: 80 },
      westPosition,
      true,
      { north: true, south: true, east: true, west: false },
    )
    vi.advanceTimersByTime(120)

    expect(westGridster.el.scrollLeft).toBe(120)
    expect(westPosition).not.toHaveBeenCalled()

    const eastGridster = makeGridster()
    const eastPosition = vi.fn()

    scroll(
      eastGridster as never,
      260,
      20,
      60,
      60,
      new MouseEvent('mousemove', { clientX: 290, clientY: 80 }),
      { clientX: 290, clientY: 80 },
      eastPosition,
      true,
      { north: true, south: true, east: false, west: true },
    )
    vi.advanceTimersByTime(120)

    expect(eastGridster.el.scrollLeft).toBe(0)
    expect(eastPosition).not.toHaveBeenCalled()
  })

  it('cancels running scroll when moving away from scroll edges', () => {
    vi.useFakeTimers()
    const gridster = makeGridster()
    const calculateItemPosition = vi.fn()
    const lastMouse = { clientX: 100, clientY: 190 }

    scroll(
      gridster as never,
      20,
      180,
      100,
      50,
      new MouseEvent('mousemove', { clientX: 100, clientY: 190 }),
      lastMouse,
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)
    const scrolled = gridster.el.scrollTop

    scroll(
      gridster as never,
      20,
      150,
      100,
      50,
      new MouseEvent('mousemove', { clientX: 100, clientY: 120 }),
      lastMouse,
      calculateItemPosition,
    )
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollTop).toBe(scrolled)
  })

  it('stops scrolling when cancelScroll is called', () => {
    vi.useFakeTimers()
    const gridster = makeGridster()
    const calculateItemPosition = vi.fn()

    scroll(
      gridster as never,
      260,
      180,
      60,
      50,
      new MouseEvent('mousemove', { clientX: 290, clientY: 190 }),
      { clientX: 290, clientY: 190 },
      calculateItemPosition,
    )
    cancelScroll()
    vi.advanceTimersByTime(120)

    expect(gridster.el.scrollLeft).toBe(0)
    expect(gridster.el.scrollTop).toBe(0)
  })
})
