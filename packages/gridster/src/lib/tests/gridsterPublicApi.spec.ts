import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { Gridster } from '../gridster'
import { GridType } from '../gridsterConfig'
import { GridsterConfigService } from '../gridsterConfig.constant'

function makeStubEl(): HTMLElement {
  const el = document.createElement('div')
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: 600 })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 600 })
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

describe('gridster public API', () => {
  it('exposes calculateLayout for template-ref consumers', () => {
    const options = ref({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      disableWarnings: true,
    })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer())
    expect(() => gs.calculateLayout()).not.toThrow()
  })

  it('exposes the api surface (calculateLayout / resize / getItemComponent)', () => {
    const options = ref({ ...GridsterConfigService, disableWarnings: true })
    const gs = new Gridster(options, makeStubEl(), makeStubRenderer())
    expect(gs.api.calculateLayout).toBeTypeOf('function')
    expect(gs.api.resize).toBeTypeOf('function')
    expect(gs.api.getItemComponent).toBeTypeOf('function')
    expect(gs.api.getNextPossiblePosition).toBeTypeOf('function')
  })
})
