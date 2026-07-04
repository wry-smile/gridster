import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { Gridster } from '../gridster'
import { GridsterItem } from '../gridsterItem'

/**
 * Unit tests for GridsterItem layer-management methods. These methods are
 * thin wrappers over the `layerIndex` field on each item; the matrix below
 * locks down the documented angular-gridster2 behaviour so any future
 * regression in the offset math is caught by `pnpm test`.
 */
describe('gridsterItem layer management', () => {
  function makeGridster() {
    const el = document.createElement('div')
    Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 1000 })
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 1000 })
    Object.defineProperty(el, 'offsetHeight', { configurable: true, value: 600 })
    Object.defineProperty(el, 'clientHeight', { configurable: true, value: 600 })
    const renderer = {
      addClass: () => {},
      removeClass: () => {},
      setStyle: () => {},
      listen: () => () => {},
    }
    // defaultLayerIndex=0, maxLayerIndex=2, baseLayerIndex=1 — matching the
    // vue3 + angular defaults from gridsterConfig.constant.ts.
    const options = ref({
      maxLayerIndex: 2,
      defaultLayerIndex: 0,
      baseLayerIndex: 1,
      maxCols: 100,
      maxRows: 100,
      margin: 10,
    })
    const gs = new Gridster(options, el, renderer)
    return { gs, el, renderer }
  }

  function makeItem(gs: Gridster, layerIndex?: number): GridsterItem {
    const item = { x: 0, y: 0, cols: 1, rows: 1, layerIndex }
    const itemComponent = new GridsterItem({
      item: ref(item),
      gridster: gs,
      el: document.createElement('div'),
      renderer: {
        addClass: () => {},
        removeClass: () => {},
        setStyle: () => {},
        listen: () => () => {},
      },
    })
    return itemComponent
  }

  it('bringToFront() without offset pushes layerIndex up to maxLayerIndex', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 0)
    item.bringToFront(0) // 0 offset → jump to top
    expect(item.item.value.layerIndex).toBe(2)
    expect(item.$item.value.layerIndex).toBe(2)
  })

  it('bringToFront(offset) steps up by offset, clamped at maxLayerIndex', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 0)
    item.bringToFront(1)
    expect(item.item.value.layerIndex).toBe(1)
    // Now ask for 5 more — should clamp at maxLayerIndex (2).
    item.bringToFront(5)
    expect(item.item.value.layerIndex).toBe(2)
  })

  it('bringToFront with negative offset is a no-op', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 1)
    item.bringToFront(-3)
    expect(item.item.value.layerIndex).toBe(1)
  })

  it('sendToBack() without offset drops layerIndex to 0', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 2)
    item.sendToBack(0)
    expect(item.item.value.layerIndex).toBe(0)
  })

  it('sendToBack(offset) steps down by offset, clamped at 0', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 2)
    item.sendToBack(1)
    expect(item.item.value.layerIndex).toBe(1)
    // Ask for 5 more — should clamp at 0.
    item.sendToBack(5)
    expect(item.item.value.layerIndex).toBe(0)
  })

  it('sendToBack with negative offset is a no-op', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 1)
    item.sendToBack(-2)
    expect(item.item.value.layerIndex).toBe(1)
  })

  it('bringToFront is a no-op when already at maxLayerIndex', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 2)
    item.bringToFront(1)
    expect(item.item.value.layerIndex).toBe(2)
  })

  it('sendToBack is a no-op when already at layerIndex 0', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, 0)
    item.sendToBack(1)
    expect(item.item.value.layerIndex).toBe(0)
  })

  it('getLayerIndexPublic returns defaultLayerIndex when item.layerIndex is undefined', () => {
    const { gs } = makeGridster()
    const item = makeItem(gs, undefined)
    expect(item.getLayerIndexPublic()).toBe(0)
  })
})