import { afterEach, describe, expect, it, vi } from 'vitest'
import { GridsterUtils } from '../core/gridsterUtils'

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('class')
})

describe('merge method', () => {
  it('merges values that are present in the allowed properties object', () => {
    const obj1 = { key1: 'value1', key2: 'value2' }
    const obj2 = { key1: 'value2', key2: 'value4' }
    const properties = { key1: 'value2', key2: 'value5' }

    expect(GridsterUtils.merge(obj1, obj2, properties)).toEqual(obj2)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(properties)
  })

  it('ignores values that are not present in the allowed properties object', () => {
    const obj1 = { key1: 'value1' }
    const obj2 = { key1: 'value3', key2: 'value4' }
    const properties = { key3: 'value2' }

    expect(GridsterUtils.merge(obj1, obj2, properties)).toEqual(obj1)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(properties)
  })

  it('deep merges allowed object values', () => {
    const obj1 = { key1: 'value1', key3: {} }
    const obj2 = { key1: 'value3', key2: 'value4', key3: { key4: 'value10' } }
    const properties = { key1: 'value3', key3: { key4: 'value11' } }
    const output = { key1: 'value3', key3: { key4: 'value10' } }

    expect(GridsterUtils.merge(obj1, obj2, properties)).toEqual(output)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(obj2)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(properties)
  })

  it('creates missing nested objects while deep merging', () => {
    const obj1 = { key1: 'value1' }
    const obj2 = { key1: 'value3', key2: 'value4', key3: { key4: 'value10' } }
    const properties = { key1: 'value3', key3: { key4: 'value11' } }
    const output = { key1: 'value3', key3: { key4: 'value10' } }

    expect(GridsterUtils.merge(obj1, obj2, properties)).toEqual(output)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(obj2)
    expect(GridsterUtils.merge(obj1, obj2, properties)).not.toEqual(properties)
  })
})

describe('check touch event', () => {
  it('keeps mouse coordinates when clientX is present', () => {
    const event = { clientX: 100, clientY: 100 }

    GridsterUtils.checkTouchEvent(event)

    expect(event.clientX).toBe(100)
    expect(event.clientY).toBe(100)
  })

  it('copies coordinates from touches when clientX is undefined', () => {
    const event: any = {
      clientX: undefined,
      clientY: undefined,
      touches: [{ clientX: 100, clientY: 100 }],
    }

    GridsterUtils.checkTouchEvent(event)

    expect(event.clientX).toBe(100)
    expect(event.clientY).toBe(100)
  })

  it('copies coordinates from changedTouches when touches are empty', () => {
    const event: any = {
      clientX: undefined,
      clientY: undefined,
      touches: [],
      changedTouches: [{ clientX: 200, clientY: 150 }],
    }

    GridsterUtils.checkTouchEvent(event)

    expect(event.clientX).toBe(200)
    expect(event.clientY).toBe(150)
  })
})

describe('check content class for event', () => {
  it('requires the configured drag handle when ignoreContent is true', () => {
    const currentTarget = document.createElement('div')
    const target = document.createElement('button')
    target.className = 'not-a-handle'
    currentTarget.appendChild(target)
    const gridster: any = {
      $options: vi.fn(() => ({
        draggable: {
          ignoreContent: true,
          dragHandleClass: 'drag-handle',
          ignoreContentClass: 'ignore-content',
        },
      })),
    }

    expect(GridsterUtils.checkContentClassForEvent(gridster, { target, currentTarget } as unknown as MouseEvent)).toBe(true)
  })

  it('allows dragging from the configured drag handle when ignoreContent is true', () => {
    const currentTarget = document.createElement('div')
    const target = document.createElement('button')
    target.className = 'drag-handle'
    currentTarget.appendChild(target)
    const gridster: any = {
      $options: vi.fn(() => ({
        draggable: {
          ignoreContent: true,
          dragHandleClass: 'drag-handle',
          ignoreContentClass: 'ignore-content',
        },
      })),
    }

    expect(GridsterUtils.checkContentClassForEvent(gridster, { target, currentTarget } as unknown as MouseEvent)).toBe(false)
  })

  it('blocks dragging from the configured ignored content class', () => {
    const currentTarget = document.createElement('div')
    const parent = document.createElement('div')
    parent.className = 'ignore-content'
    const target = document.createElement('button')
    parent.appendChild(target)
    currentTarget.appendChild(parent)
    const gridster: any = {
      $options: vi.fn(() => ({
        draggable: {
          ignoreContent: false,
          dragHandleClass: 'drag-handle',
          ignoreContentClass: 'ignore-content',
        },
      })),
    }

    expect(GridsterUtils.checkContentClassForEvent(gridster, { target, currentTarget } as unknown as MouseEvent)).toBe(true)
  })
})

describe('check content class', () => {
  it('returns false when target and current element are the same', () => {
    const target = document.createElement('div')

    expect(GridsterUtils.checkContentClass(target, target, 'content')).toBe(false)
  })

  it('walks up the DOM tree to find the configured class', () => {
    const currentTarget = document.createElement('div')
    currentTarget.className = 'current'
    const parent = document.createElement('div')
    parent.className = 'content'
    const target = document.createElement('button')
    parent.appendChild(target)
    currentTarget.appendChild(parent)

    expect(GridsterUtils.checkContentClass(target, currentTarget, 'content')).toBe(true)
    expect(GridsterUtils.checkContentClass(target, currentTarget, 'current')).toBe(false)
    expect(GridsterUtils.checkContentClass(target, currentTarget, 'missing')).toBe(false)
  })
})

describe('check drag handle class', () => {
  it('walks up the DOM tree to find the configured drag handle', () => {
    const currentTarget = document.createElement('div')
    const parent = document.createElement('div')
    parent.className = 'drag-handle'
    const target = document.createElement('button')
    parent.appendChild(target)
    currentTarget.appendChild(parent)

    expect(GridsterUtils.checkDragHandleClass(target, currentTarget, 'drag-handle', 'ignore-content')).toBe(true)
  })

  it('stops when it finds ignored content before the drag handle', () => {
    const currentTarget = document.createElement('div')
    const parent = document.createElement('div')
    parent.className = 'ignore-content'
    const target = document.createElement('button')
    parent.appendChild(target)
    currentTarget.appendChild(parent)

    expect(GridsterUtils.checkDragHandleClass(target, currentTarget, 'drag-handle', 'ignore-content')).toBe(false)
  })
})

describe('check compare items', () => {
  it('returns -1 when the first item is further away from origin based on y-value', () => {
    expect(GridsterUtils.compareItems({ x: 2, y: 2 }, { x: 1, y: 1 })).toBe(-1)
  })

  it('returns -1 when the first item is further away from origin based on x-value', () => {
    expect(GridsterUtils.compareItems({ x: 2, y: 2 }, { x: 1, y: 2 })).toBe(-1)
  })

  it('returns 1 when the second item is further away from origin based on y-value', () => {
    expect(GridsterUtils.compareItems({ x: 1, y: 1 }, { x: 2, y: 2 })).toBe(1)
  })

  it('returns 1 when the second item is further away from origin based on x-value', () => {
    expect(GridsterUtils.compareItems({ x: 1, y: 2 }, { x: 2, y: 2 })).toBe(1)
  })
})
