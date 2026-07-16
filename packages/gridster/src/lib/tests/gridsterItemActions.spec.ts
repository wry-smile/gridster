import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useGridsterItemActions } from '../composables/actions/useGridsterItemActions'

function createStore() {
  return {
    runtime: {
      items: ref<GridsterItemConfig[]>([]),
      calculateLayout$: {
        next: vi.fn(),
      },
    },
    modules: {
      items: {
        addItem: vi.fn(),
        removeItem: vi.fn(),
      },
    },
  }
}

describe('gridster item actions', () => {
  it('mutates the internal items collection with object and function matchers', () => {
    const store = createStore()
    const actions = useGridsterItemActions(() => store as any)
    const first = { id: 'a', x: 0, y: 0, cols: 1, rows: 1 }
    const second = { id: 'b', x: 1, y: 0, cols: 1, rows: 1 }

    expect(actions.addItem(first)).toBe(first)
    actions.addItem(second)
    expect(store.runtime.items.value).toEqual([first, second])

    expect(actions.updateItem(first, { x: 2 })).toEqual({ ...first, x: 2 })
    expect(store.runtime.items.value[0]).toMatchObject({ id: 'a', x: 2 })

    expect(actions.updateItem(item => item.id === 'b', item => ({ ...item, rows: 2 }))).toEqual({ ...second, rows: 2 })
    expect(store.runtime.items.value[1]).toMatchObject({ id: 'b', rows: 2 })

    expect(actions.updateItem(item => item.id === 'missing', { x: 3 })).toBeNull()
    expect(actions.removeItem(item => item.id === 'a')).toEqual([expect.objectContaining({ id: 'a' })])
    expect(store.runtime.items.value).toEqual([expect.objectContaining({ id: 'b' })])

    actions.setItems([first])
    expect(store.runtime.items.value).toEqual([first])
  })

  it('forwards component registration to the items module', () => {
    const store = createStore()
    const actions = useGridsterItemActions(() => store as any)
    const itemComponent = { id: 'component' }

    actions.addItemComponent(itemComponent as any)
    actions.removeItemComponent(itemComponent as any)

    expect(store.modules.items.addItem).toHaveBeenCalledWith(itemComponent)
    expect(store.modules.items.removeItem).toHaveBeenCalledWith(itemComponent)
  })

  it('syncs mounted and not-yet-mounted item components through the right path', () => {
    const store = createStore()
    const actions = useGridsterItemActions(() => store as any)
    const item = { id: 'a', x: 1, y: 0, cols: 1, rows: 1 }
    const newSnapshot = { ...item, x: 2 }
    const oldSnapshot = { ...item, x: 0 }
    const mountedComponent = {
      init: true,
      setItem: vi.fn(),
      checkItemChanges: vi.fn(),
      setSize: vi.fn(),
    }

    actions.syncItem(mountedComponent as any, item, newSnapshot, oldSnapshot)

    expect(mountedComponent.setItem).toHaveBeenCalledWith(item)
    expect(mountedComponent.checkItemChanges).toHaveBeenCalledWith(newSnapshot, oldSnapshot)
    expect(mountedComponent.setSize).toHaveBeenCalledOnce()
    expect(store.runtime.calculateLayout$.next).not.toHaveBeenCalled()

    const pendingComponent = {
      init: false,
      setItem: vi.fn(),
      checkItemChanges: vi.fn(),
      setSize: vi.fn(),
    }

    actions.syncItem(pendingComponent as any, item, newSnapshot, oldSnapshot)

    expect(pendingComponent.setItem).toHaveBeenCalledWith(item)
    expect(pendingComponent.checkItemChanges).not.toHaveBeenCalled()
    expect(pendingComponent.setSize).not.toHaveBeenCalled()
    expect(store.runtime.calculateLayout$.next).toHaveBeenCalledOnce()
  })
})
