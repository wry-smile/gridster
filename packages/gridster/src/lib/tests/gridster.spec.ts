import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { Gridster } from '../gridster'
import { GridsterConfigService } from '../gridsterConfig.constant'

function makeStubEl(): HTMLElement {
  const el = document.createElement('div')
  // provide deterministic size for offsetWidth/clientWidth paths
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: 600 })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 600 })
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 600 })
  el.scrollLeft = 0
  el.scrollTop = 0
  el.getBoundingClientRect = () => ({
    top: 0,
    left: 0,
    right: 1000,
    bottom: 600,
    width: 1000,
    height: 600,
    x: 0,
    y: 0,
    toJSON() {},
  })
  return el
}

function makeStubRenderer() {
  return {
    setStyle: () => {},
    addClass: () => {},
    removeClass: () => {},
    listen: () => () => {},
  }
}

describe('gridster position helpers', () => {
  it('should clamp pixel positions to the configured grid bounds', () => {
    const options = ref({ maxCols: 3, maxRows: 2 })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer())
    gs.curColWidth = 100
    gs.curRowHeight = 100

    expect(gs.pixelsToPositionX(260, Math.round)).toBe(2)
    expect(gs.pixelsToPositionY(160, Math.round)).toBe(1)
  })

  it('should allow unlimited pixel positions when noLimit is true', () => {
    const options = ref({ maxCols: 3, maxRows: 2 })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer())
    gs.curColWidth = 100
    gs.curRowHeight = 100

    expect(gs.pixelsToPositionX(260, Math.round, true)).toBe(3)
    expect(gs.pixelsToPositionY(160, Math.round, true)).toBe(2)
  })

  it('keeps GridsterConfigService defaults available for users', () => {
    // smoke test that the constant is wired and default values remain stable
    expect(GridsterConfigService.gridType).toBeDefined()
    expect(GridsterConfigService.minCols).toBe(1)
    expect(GridsterConfigService.maxRows).toBe(100)
  })

  it('checkIfMobile uses curWidth when useBodyForBreakpoint is false', () => {
    const options = ref({ mobileBreakpoint: 640, useBodyForBreakpoint: false })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer()) as unknown as { curWidth: number, checkIfMobile: () => boolean }
    gs.curWidth = 1000
    expect(gs.checkIfMobile()).toBe(false)
    gs.curWidth = 500
    expect(gs.checkIfMobile()).toBe(true)
  })

  it('checkIfMobile uses document.body.clientWidth when useBodyForBreakpoint is true', () => {
    // With mobileBreakpoint=100000 and any plausible body width,
    // checkIfMobile must return true (mobile). With -1, false (not
    // mobile). We don't pin jsdom's exact body width; just assert the
    // mapping works for both extremes.
    const options = ref({ mobileBreakpoint: 100000, useBodyForBreakpoint: true })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer()) as unknown as { checkIfMobile: () => boolean }
    expect(gs.checkIfMobile()).toBe(true)

    const options2 = ref({ mobileBreakpoint: -1, useBodyForBreakpoint: true })
    const gs2 = new Gridster(options2, makeStubEl(), makeStubRenderer()) as unknown as { checkIfMobile: () => boolean }
    expect(gs2.checkIfMobile()).toBe(false)
  })
})
