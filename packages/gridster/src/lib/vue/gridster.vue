<script setup lang="ts">
import type { GridsterConfig } from '../core/gridster-config'
import type { GridsterItemConfig } from '../core/gridster-item-config'
import type { GridsterItemEventPayload } from './payload'
import type { GridsterEventEmitters } from './use-gridster-events'
import type {
  GridsterDragEventPayload,
  GridsterDropOverItemsEventPayload,
  GridsterEmptyCellDropEventPayload,
  GridsterEmptyCellEventPayload,
  GridsterEventPayload,
  GridsterInitEventPayload,
  GridsterItemPushEventPayload,
  GridsterItemValidateEventPayload,
} from './use-gridster-hooks'
import {
  computed,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  patchProp,
  onUnmounted,
  onUpdated,
  shallowRef,
  triggerRef,
  useTemplateRef,
  watch,
} from 'vue'
import { Gridster } from '../core/gridster'
import {
  createScopedListener,
  bindGridMeasurements,
  gridPadding,
  gridClasses,
} from './render-state'
import { bindOptions } from './bind-options'
import { provideHost } from './context'
import GridsterItem from './gridster-item.vue'
import GridsterLines from './gridster-lines.vue'
import { getPreviewStyle } from '../core/gridster-preview'
import { useGridsterEventEmitters } from './use-gridster-events'

const props = defineProps<{
  options?: GridsterConfig
  itemKey?: string | ((item: GridsterItemConfig, index: number) => PropertyKey)
  items?: GridsterItemConfig[]
  onEmptyCellClick?: (payload: GridsterEmptyCellEventPayload) => void
  onEmptyCellContextMenu?: (payload: GridsterEmptyCellEventPayload) => void
  onEmptyCellDrag?: (payload: GridsterEmptyCellEventPayload) => void
  onEmptyCellDrop?: (payload: GridsterEmptyCellDropEventPayload) => void
  selected?: GridsterItemConfig[]
}>()

const emit = defineEmits<{
  'update:selected': [items: GridsterItemConfig[]]
  'update:items': [items: GridsterItemConfig[]]
  init: [payload: GridsterInitEventPayload]
  destroy: [payload: GridsterEventPayload]
  'grid-size-changed': [payload: GridsterEventPayload]
  'item-init': [payload: GridsterItemEventPayload]
  'item-change': [payload: GridsterItemEventPayload]
  'item-push': [payload: GridsterItemPushEventPayload]
  'item-resize': [payload: GridsterItemEventPayload]
  'item-removed': [payload: GridsterItemEventPayload]
  'item-validate': [payload: GridsterItemValidateEventPayload]
  'drag-start': [payload: GridsterDragEventPayload]
  'drag-stop': [payload: GridsterDragEventPayload]
  'resize-start': [payload: GridsterDragEventPayload]
  'resize-stop': [payload: GridsterDragEventPayload]
  'drop-over-items': [payload: GridsterDropOverItemsEventPayload]
}>()

const slots = defineSlots<{
  default?: (scope: { grid: typeof grid; items: GridsterItemConfig[] }) => unknown
  item?: (scope: {
    grid: typeof grid
    item: GridsterItemConfig
    index: number
    moving: boolean
    resizing: boolean
    selected: boolean
    bringToFront: (offset?: number) => void
    sendToBack: (offset?: number) => void
  }) => unknown
  hover?: () => unknown
}>()
const root = useTemplateRef<HTMLElement>('root')
const hover = useTemplateRef<HTMLElement>('hover')

const listen = createScopedListener()
const context = provideHost()
const { items: gridItems, engine, events, grid, options: gridOptions } = context
const preview = useTemplateRef<HTMLElement>('preview')
const padding = computed(() => gridPadding(engine.value))
// Moving one tile must not invalidate the scoped slots of every other tile.
const revision = shallowRef(0)
const readRevision = () => revision.value
let mobile = false
function invalidate(scope?: 'layout') {
  revision.value++
  const instance = engine.value
  if (!instance) return
  if (scope !== 'layout' || mobile !== instance.mobile || instance.guestPlaces().length) {
    mobile = instance.mobile
    triggerRef(engine)
  }
}
const config = grid.optionsStrict
const bound = computed(() =>
  bindOptions(context, !!props.items || !!slots.item, (selected) =>
    emit('update:selected', selected),
  ),
)
function keyOf(item: GridsterItemConfig, index: number): PropertyKey {
  const key = props.itemKey ?? 'id'
  return typeof key === 'function' ? key(item, index) : (item[key] ?? index)
}

useGridsterEventEmitters(emit as GridsterEventEmitters, events)
watch(
  () => props.onEmptyCellClick,
  (listener, _, cleanup) => {
    if (listener) cleanup(events.hooks.emptyCellClick.on(listener))
  },
  { immediate: true },
)
watch(
  () => props.onEmptyCellContextMenu,
  (listener, _, cleanup) => {
    if (listener) cleanup(events.hooks.emptyCellContextMenu.on(listener))
  },
  { immediate: true },
)
watch(
  () => props.onEmptyCellDrag,
  (listener, _, cleanup) => {
    if (listener) cleanup(events.hooks.emptyCellDrag.on(listener))
  },
  { immediate: true },
)
watch(
  () => props.onEmptyCellDrop,
  (listener, _, cleanup) => {
    if (listener) cleanup(events.hooks.emptyCellDrop.on(listener))
  },
  { immediate: true },
)
context.model.publish = (value) => emit('update:items', value)
events.hooks.itemChange.on(() => {
  if (props.items) context.model.publish(gridItems.value.slice())
})
watch(
  () => props.items,
  (value, old) => {
    if (value || old) gridItems.value = value ?? []
  },
  { immediate: true },
)
watch(
  () => props.options,
  (value, old) => {
    if (value || old) gridOptions.value = value ?? {}
  },
  { immediate: true },
)
watch(gridOptions, () => engine.value?.applyOptions(), { deep: true })
// Removing a Vue listener must release any non-passive touch listener it installed.
const { emptyCellClick, emptyCellDrop, emptyCellDrag, emptyCellContextMenu } = events.hooks
watch(
  [
    emptyCellClick.hasHandlers,
    emptyCellDrop.hasHandlers,
    emptyCellDrag.hasHandlers,
    emptyCellContextMenu.hasHandlers,
  ],
  () => {
    const instance = engine.value
    if (!instance) return
    const current = instance.$options()
    const callbacks = bound.value
    instance.emptyCell.updateOptions({
      ...current,
      enableEmptyCellClick: current.enableEmptyCellClick && !!callbacks.emptyCellClickCallback,
      enableEmptyCellDrop: current.enableEmptyCellDrop && !!callbacks.emptyCellDropCallback,
      enableEmptyCellDrag: current.enableEmptyCellDrag && !!callbacks.emptyCellDragCallback,
      enableEmptyCellContextMenu:
        current.enableEmptyCellContextMenu && !!callbacks.emptyCellContextMenuCallback,
    })
  },
)

onBeforeUpdate(() => {
  context.patch.active = true
})
onUpdated(context.flushPatch)

onMounted(() => {
  const instance = new Gridster(root.value!, hover.value!, () => bound.value, invalidate, listen)
  bindGridMeasurements(instance)
  // Hit testing and drop callbacks can observe these layers before Vue's next tick.
  const hint = preview.value!
  const cell = hover.value!
  watch(instance.hoverStyle, (style, previous) => patchProp(cell, 'style', previous, style), {
    flush: 'sync',
  })
  watch(
    instance.preview,
    (frame, previous) => {
      if (!!frame?.line !== !!previous?.line) {
        patchProp(
          hint,
          'class',
          null,
          frame?.line ? 'gridster-preview gridster-preview-line' : 'gridster-preview',
        )
      }
      patchProp(hint, 'style', previous?.style, frame?.style)
    },
    { flush: 'sync' },
  )
  engine.value = instance
  instance.onInteractionEnd = (kind, itemComponent, event) => {
    events.hooks[kind].trigger({ item: itemComponent.item(), itemComponent, event })
  }
  instance.init()
  for (const mount of context.pending) mount(instance)
  context.pending.clear()
  instance.ready()
  instance.applyOptions()
  if (props.selected) instance.api.setSelectedItems(props.selected)
})

watch(
  () => props.selected?.slice(),
  (selected) => engine.value?.api.setSelectedItems(selected ?? []),
  { flush: 'post' },
)

onBeforeUnmount(() => {
  engine.value?.destroy()
  context.model.publish = () => {}
})
onUnmounted(() => {
  engine.value = undefined
  context.attached = false
})

defineExpose({
  grid,
  get $gridster() {
    return engine.value
  },
  get api() {
    return { ...engine.value?.api, getItemController: grid.getItemController }
  },
})
</script>

<template>
  <div ref="root" class="gridster" :class="gridClasses(engine)" :style="padding">
    <GridsterLines :engine="engine" :revision="readRevision" />
    <template v-if="slots.item">
      <GridsterItem v-for="(item, index) in gridItems" :key="keyOf(item, index)" :item="item">
        <template #default="state">
          <slot name="item" v-bind="state" :item="item" :index="index" :grid="grid" />
        </template>
      </GridsterItem>
    </template>
    <slot :grid="grid" :items="gridItems" />
    <div ref="preview" class="gridster-preview" />
    <template v-if="engine">
      <div
        v-for="(place, i) in engine.guestPlaces()"
        :key="i"
        class="gridster-preview gridster-preview-group"
        :style="getPreviewStyle(engine, place)"
      />
    </template>
    <div ref="hover" class="gridster-empty-cell-hover">
      <slot name="hover" />
    </div>
    <div
      v-if="config.draggable.keyboard || config.resizable.keyboard"
      class="gridster-announcer"
      aria-live="assertive"
      aria-atomic="true"
    >
      {{ engine?.announcement() }}
    </div>
  </div>
</template>
