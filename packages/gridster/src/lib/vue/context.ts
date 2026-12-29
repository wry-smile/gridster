import type { InjectionKey, MaybeRefOrGetter } from 'vue'
import type { Gridster } from '../core/gridster'
import type { GridsterConfig } from '../core/gridster-config'
import type { GridsterItem } from '../core/gridster-item'
import type { GridsterItemConfig as Item } from '../core/gridster-item-config'
import { computed, inject, provide, reactive, shallowRef, toRaw, toValue, watch } from 'vue'
import { resolveConfig } from '../core/gridster'
import { createGridsterEvents, useGridsterEventActions } from './use-gridster-events'

export type GridsterUseOptions = MaybeRefOrGetter<GridsterConfig | undefined>
export type GridsterOptionsUpdater = GridsterConfig | ((current: GridsterConfig) => GridsterConfig)
type Matcher = Item | ((item: Item, index: number) => boolean)
type Update = Partial<Item> | ((item: Item) => Item)

function matches(target: Matcher, item: Item, index: number) {
  return typeof target === 'function' ? target(item, index) : toRaw(item) === toRaw(target)
}

function createContext() {
  const engine = shallowRef<Gridster>()
  const options = shallowRef<GridsterConfig>({})
  const optionsStrict = computed(() => resolveConfig(options.value))
  const events = createGridsterEvents()
  const items = shallowRef<Item[]>([])
  // Vue patches retained keys before inserting new siblings. Replay this render
  // in template order so collision rechecks see the same intermediate layout.
  const patch = { active: false, tasks: new Map<HTMLElement, () => void>() }
  function schedule(el: HTMLElement, task: () => void) {
    if (patch.active) patch.tasks.set(el, task)
    else task()
  }
  function flushPatch() {
    patch.active = false
    const tasks = [...patch.tasks]
    patch.tasks.clear()
    tasks.sort(([a], [b]) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    for (const [, task] of tasks) task()
  }
  const pending = new Set<(grid: Gridster) => void>()
  const model = { publish: (_items: Item[]) => {} }
  const getItems = () => items.value
  const list = computed({ get: getItems, set: setItems })
  function setItems(next: Item[]) {
    items.value = reactive(next)
    model.publish(items.value)
  }
  function updateItem(target: Matcher, update: Update) {
    const next = items.value.slice()
    const index = next.findIndex((item, i) => matches(target, item, i))
    if (index < 0) return null
    const current = next[index]
    const changed = typeof update === 'function' ? update(current) : { ...current, ...update }
    const mounted = getItemComponent(current)
    if (mounted && ['x', 'y', 'cols', 'rows'].some((key) => current[key] !== changed[key])) {
      const result = mounted.gridster.api.updateItem(mounted.item(), changed)
      if (!result.ok) return null
    }
    next[index] = changed
    setItems(next)
    return next[index]
  }
  function removeItem(target: Matcher) {
    const removed: Item[] = []
    const kept: Item[] = []
    items.value.forEach((item, index) => (matches(target, item, index) ? removed : kept).push(item))
    if (removed.length) setItems(kept)
    return removed
  }
  function getItemComponent(target: Matcher) {
    return engine.value?.grid.find((component, i) => matches(target, component.item(), i))
  }
  function controller(read: () => GridsterItem, source: () => Item = () => read().item()) {
    return {
      getItem: source,
      update: (update: Update) => updateItem(source(), update),
      remove: () => removeItem(source()),
      bringToFront(offset = 1) {
        read().bringToFront(offset)
        return read().item()
      },
      sendToBack(offset = 1) {
        read().sendToBack(offset)
        return read().item()
      },
      getLayerIndex: () => read().getLayerIndex(),
      getZIndex: () => read().zIndex(),
      canBeDragged: () => read().canBeDragged(),
      canBeResized: () => read().canBeResized(),
    }
  }
  function setOptions(update: GridsterOptionsUpdater) {
    options.value = typeof update === 'function' ? update(options.value) : update
  }
  const grid = {
    ...useGridsterEventActions(events),
    items: computed(getItems),
    options: computed(() => options.value),
    optionsStrict,
    get api() {
      return engine.value?.api
    },
    getOptions: () => options.value,
    getOptionsStrict: () => optionsStrict.value,
    setOptions,
    updateOptions(update: GridsterOptionsUpdater) {
      setOptions((current) => ({
        ...current,
        ...(typeof update === 'function' ? update(current) : update),
      }))
    },
    getItems,
    getItem: (target: Matcher) => items.value.find((item, i) => matches(target, item, i)) ?? null,
    getItemComponent,
    getItemComponents: () => engine.value?.grid.slice() ?? [],
    getItemController(target: Matcher) {
      const item = getItemComponent(target)
      return item ? controller(() => item) : null
    },
    getItemControllers: () => engine.value?.grid.map((item) => controller(() => item)) ?? [],
    setItems,
    addItem<T extends Item>(item: T): T | null {
      const mounted = engine.value
      if (mounted) {
        if (!mounted.api.addItem(item).ok) return null
        if (mounted.options().items) return item
      }
      setItems([...items.value, item])
      return item
    },
    removeItem,
    updateItem,
    calculateLayout: () => engine.value?.calculateLayout(),
    resize: () => engine.value?.onResize(),
    getNextPossiblePosition: (item: Item, start?: { x?: number; y?: number }) =>
      engine.value?.getNextPossiblePosition(item, start) ?? false,
    getFirstPossiblePosition: (item: Item) => engine.value?.getFirstPossiblePosition(item) ?? item,
    getLastPossiblePosition: (item: Item) => engine.value?.getLastPossiblePosition(item) ?? item,
  }
  return {
    engine,
    grid,
    list,
    items,
    options,
    events,
    model,
    controller,
    pending,
    patch,
    schedule,
    flushPatch,
    attached: false,
  }
}

type Context = ReturnType<typeof createContext>
export type GridsterInstance = Context['grid']
export type GridsterItemController = ReturnType<Context['controller']>
const key: InjectionKey<Context> = Symbol('Gridster')
export const itemKey: InjectionKey<GridsterItemController> = Symbol('GridsterItem')

export function provideHost() {
  const parent = inject(key, null)
  const context = parent && !parent.attached ? parent : createContext()
  context.attached = true
  provide(key, context)
  return context
}

export function useContext() {
  const context = inject(key, null)
  if (!context) throw new Error('GridsterItem requires a parent Gridster')
  return context
}

export function useGridster(options?: GridsterUseOptions): GridsterInstance {
  const parent = inject(key, null)
  const context = parent ?? createContext()
  if (!parent) provide(key, context)
  if (options)
    watch(
      () => toValue(options),
      (value) => context.grid.setOptions(value ?? {}),
      { immediate: true, deep: true },
    )
  return context.grid
}

export function useGridsterItem() {
  const item = inject(itemKey, null)
  if (!item) throw new Error('useGridsterItem requires a parent GridsterItem')
  return item
}
