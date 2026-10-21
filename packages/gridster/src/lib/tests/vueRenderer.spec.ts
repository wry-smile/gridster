import { describe, expect, it } from 'vitest'
import { createGridsterRender } from '../adapters/vueRenderer'

describe('createGridsterRender', () => {
  it('updates styles through a shallow reactive state object', () => {
    const render = createGridsterRender()

    render.setStyle('width', 100)
    render.setStyle('height', null)
    render.setStyles({ transform: 'translate3d(1px, 2px, 0)' })

    expect(render.state.value.style).toEqual({
      width: '100',
      height: '',
      transform: 'translate3d(1px, 2px, 0)',
    })
  })

  it('updates class flags without mutating the previous state object', () => {
    const render = createGridsterRender()
    const previousState = render.state.value

    render.addClass('mobile')
    render.toggleClass('display-grid', true)
    render.removeClass('mobile')

    expect(render.state.value).not.toBe(previousState)
    expect(render.state.value.classMap).toEqual({
      'mobile': false,
      'display-grid': true,
    })
  })

  it('keeps render state stable when styles and classes do not change', () => {
    const render = createGridsterRender()
    render.setStyles({ width: '100px', height: '50px' })
    render.addClass('mobile')
    const currentState = render.state.value

    render.setStyle('width', '100px')
    render.setStyles({ width: '100px', height: '50px' })
    render.addClass('mobile')

    expect(render.state.value).toBe(currentState)
  })
})
