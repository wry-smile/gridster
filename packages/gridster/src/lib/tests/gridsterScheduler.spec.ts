import type { Gridster } from '../composables/store/createGridster'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useGridsterScheduler } from '../composables/layout/useGridsterScheduler'
import { GridType } from '../config/gridsterConfig'

function setElementSizes(el: HTMLElement, sizes: Partial<{
  offsetWidth: number
  offsetHeight: number
  clientWidth: number
  clientHeight: number
}>): void {
  for (const [key, value] of Object.entries(sizes)) {
    Object.defineProperty(el, key, {
      configurable: true,
      value,
    })
  }
}

function createGridsterStub(options: { gridType?: GridType, mobile?: boolean } = {}) {
  const el = document.createElement('div')
  setElementSizes(el, {
    offsetWidth: 300,
    offsetHeight: 200,
    clientWidth: 280,
    clientHeight: 180,
  })

  return {
    el,
    mobile: options.mobile ?? false,
    curWidth: 100,
    curHeight: 100,
    calculateLayout: vi.fn(),
    checkIfToResize: vi.fn(() => true),
    onResize: vi.fn(),
    config: {
      $options: vi.fn(() => ({
        gridType: options.gridType ?? GridType.Fit,
      })),
    },
  } as unknown as Gridster & {
    calculateLayout: ReturnType<typeof vi.fn>
    checkIfToResize: ReturnType<typeof vi.fn>
    onResize: ReturnType<typeof vi.fn>
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useGridsterScheduler', () => {
  it('coalesces scheduled layouts and skips pending work after destroy', async () => {
    const gridster = createGridsterStub()
    const scheduler = useGridsterScheduler(gridster)

    scheduler.scheduleLayout()
    scheduler.calculateLayout$.next()

    await Promise.resolve()

    expect(gridster.calculateLayout).toHaveBeenCalledTimes(1)

    scheduler.scheduleLayout()
    scheduler.destroy()

    await Promise.resolve()

    expect(scheduler.isDestroyed()).toBe(true)
    expect(gridster.calculateLayout).toHaveBeenCalledTimes(1)
  })

  it('can reactivate after destroy and schedule layout again', async () => {
    const gridster = createGridsterStub()
    const scheduler = useGridsterScheduler(gridster)

    scheduler.destroy()
    scheduler.activate()
    scheduler.scheduleLayout()

    await Promise.resolve()

    expect(scheduler.isDestroyed()).toBe(false)
    expect(gridster.calculateLayout).toHaveBeenCalledOnce()
  })

  it('uses offset size for fit grids outside mobile mode', () => {
    vi.useFakeTimers()
    const gridster = createGridsterStub({ gridType: GridType.Fit, mobile: false })
    const scheduler = useGridsterScheduler(gridster)

    scheduler.resize$.next()
    vi.advanceTimersByTime(100)

    expect(gridster.checkIfToResize).toHaveBeenCalledOnce()
    expect(gridster.onResize).toHaveBeenCalledOnce()

    gridster.curWidth = 300
    gridster.curHeight = 200
    scheduler.scheduleResizeCheck()
    vi.advanceTimersByTime(100)

    expect(gridster.onResize).toHaveBeenCalledOnce()
  })

  it('uses client size for mobile fit grids and non-fit grids', () => {
    vi.useFakeTimers()
    const mobileFit = createGridsterStub({ gridType: GridType.Fit, mobile: true })
    const mobileScheduler = useGridsterScheduler(mobileFit)

    mobileFit.curWidth = 280
    mobileFit.curHeight = 100
    mobileScheduler.scheduleResizeCheck()
    vi.advanceTimersByTime(100)

    expect(mobileFit.onResize).toHaveBeenCalledOnce()

    const fixed = createGridsterStub({ gridType: GridType.Fixed, mobile: false })
    const fixedScheduler = useGridsterScheduler(fixed)
    fixed.curWidth = 280
    fixed.curHeight = 180

    fixedScheduler.scheduleResizeCheck()
    vi.advanceTimersByTime(100)

    expect(fixed.onResize).not.toHaveBeenCalled()
  })

  it('debounces resize checks and clears pending timers on destroy', () => {
    vi.useFakeTimers()
    const gridster = createGridsterStub()
    const scheduler = useGridsterScheduler(gridster)

    scheduler.scheduleResizeCheck()
    scheduler.scheduleResizeCheck()
    vi.advanceTimersByTime(99)

    expect(gridster.checkIfToResize).not.toHaveBeenCalled()

    scheduler.destroy()
    vi.advanceTimersByTime(1)

    expect(gridster.checkIfToResize).not.toHaveBeenCalled()

    scheduler.scheduleResizeCheck()
    vi.advanceTimersByTime(100)

    expect(gridster.checkIfToResize).not.toHaveBeenCalled()

    scheduler.setDestroyed(false)
    scheduler.scheduleResizeCheck()
    gridster.checkIfToResize.mockReturnValueOnce(false)
    vi.advanceTimersByTime(100)

    expect(gridster.checkIfToResize).toHaveBeenCalledOnce()
    expect(gridster.onResize).not.toHaveBeenCalled()
  })
})
