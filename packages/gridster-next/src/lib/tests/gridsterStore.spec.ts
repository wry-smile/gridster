import type { GridsterStore } from '../composables/store/createGridsterStore'
import { describe, expect, it } from 'vitest'
import { createApp, defineComponent, h } from 'vue'
import { createGridster } from '../composables/store/createGridster'
import { provideGridsterStore, tryUseGridsterStore, useGridsterStore } from '../composables/store/useGridsterStore'

function createStore(): GridsterStore {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridster({ disableWarnings: true }, el)
}

describe('useGridsterStore', () => {
  it('provides and injects the current gridster store', () => {
    const store = createStore()
    let provided: GridsterStore | undefined
    let injected: GridsterStore | null = null
    const host = document.createElement('div')

    const Child = defineComponent({
      setup() {
        injected = useGridsterStore()
        return () => null
      },
    })
    const Parent = defineComponent({
      setup() {
        provided = provideGridsterStore(store)
        return () => h(Child)
      },
    })

    const app = createApp(Parent)
    app.mount(host)

    expect(provided).toBe(store)
    expect(injected).toBe(store)

    app.unmount()
  })

  it('returns null from optional injection and throws from required injection when missing', () => {
    let optionalStore: GridsterStore | null | undefined
    let requiredError: unknown
    const host = document.createElement('div')

    const Consumer = defineComponent({
      setup() {
        optionalStore = tryUseGridsterStore()
        try {
          useGridsterStore()
        }
        catch (error) {
          requiredError = error
        }
        return () => null
      },
    })

    const app = createApp(Consumer)
    app.mount(host)

    expect(optionalStore).toBeNull()
    expect(requiredError).toBeInstanceOf(Error)
    expect((requiredError as Error).message).toBe('Gridster store was not found. Make sure the component is used inside <Gridster>.')

    app.unmount()
  })
})
