<script setup lang="ts">
import type { GridsterEventEmitters } from '../composables/events/useGridsterEvents'
import type {
  GridsterDragEventPayload,
  GridsterDropOverItemsEventPayload,
  GridsterEmptyCellDropEventPayload,
  GridsterEmptyCellEventPayload,
  GridsterEventPayload,
  GridsterInitEventPayload,
  GridsterItemValidateEventPayload,
} from '../composables/events/useGridsterHooks'
import type { GridsterItemEventPayload } from '../composables/items/createGridsterItem'
import type { GridsterConfig } from '../config/gridsterConfig'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { computed, getCurrentInstance, onBeforeUnmount, toRef, useTemplateRef } from 'vue'
import { useGridsterEventEmitters } from '../composables/events/useGridsterEvents'
import { useGridster } from '../composables/store/useGridster'
import { provideGridsterStore } from '../composables/store/useGridsterStore'
import { useGridsterWatchProps } from '../composables/store/useGridsterWatchProps'
import GridsterPreview from './GridsterPreview.vue'

const props = defineProps<{
  options?: GridsterConfig
  items?: GridsterItemConfig[]
}>()

const emit = defineEmits<{
  'update:items': [items: GridsterItemConfig[]]
  'init': [payload: GridsterInitEventPayload]
  'destroy': [payload: GridsterEventPayload]
  'grid-size-changed': [payload: GridsterEventPayload]
  'item-init': [payload: GridsterItemEventPayload]
  'item-change': [payload: GridsterItemEventPayload]
  'item-resize': [payload: GridsterItemEventPayload]
  'item-removed': [payload: GridsterItemEventPayload]
  'item-validate': [payload: GridsterItemValidateEventPayload]
  'drag-start': [payload: GridsterDragEventPayload]
  'drag-stop': [payload: GridsterDragEventPayload]
  'resize-start': [payload: GridsterDragEventPayload]
  'resize-stop': [payload: GridsterDragEventPayload]
  'drop-over-items': [payload: GridsterDropOverItemsEventPayload]
  'empty-cell-click': [payload: GridsterEmptyCellEventPayload]
  'empty-cell-context-menu': [payload: GridsterEmptyCellEventPayload]
  'empty-cell-drop': [payload: GridsterEmptyCellDropEventPayload]
  'empty-cell-drag': [payload: GridsterEmptyCellEventPayload]
}>()

const rootRef = useTemplateRef<HTMLElement>('rootRef')
const previewRef = useTemplateRef<InstanceType<typeof GridsterPreview>>('previewRef')
const optionsRef = toRef(props, 'options')
const itemsRef = toRef(props, 'items')
const gridster = useGridster(optionsRef, rootRef, previewRef)
const instance = getCurrentInstance()
useGridsterEventEmitters(emit as GridsterEventEmitters, gridster.events)
const { layoutState, render } = gridster
const { style: renderStyle, classMap: renderClassMap } = render

provideGridsterStore(gridster)

const propsWatcher = useGridsterWatchProps({
  gridster,
  items: itemsRef,
  hasItemsModel: () => !!instance?.vnode.props?.['onUpdate:items'],
  emitItems: items => emit('update:items', items),
})

onBeforeUnmount(() => {
  propsWatcher.stop()
})

defineExpose({
  $gridster: gridster,
  api: gridster.runtime.api,
})

const columnsLength = computed(() => layoutState.value.columnsLength)
const rowsLength = computed(() => layoutState.value.rowsLength)

const columnsArray = computed(() => {
  return Array.from({ length: columnsLength.value })
})

const rowsArray = computed(() => {
  return Array.from({ length: rowsLength.value })
})

const rootClasses = computed(() => {
  return {
    gridster: true,
    ...renderClassMap.value,
  }
})

const rootStyle = computed(() => {
  return renderStyle.value
})

const columnStyleAt = (i: number) => gridster.modules.gridRenderer.getGridColumnStyle(i)
const rowStyleAt = (i: number) => gridster.modules.gridRenderer.getGridRowStyle(i)
</script>

<template>
  <div ref="rootRef" :class="rootClasses" :style="rootStyle">
    <div
      v-for="(_, i) in columnsArray"
      :key="`col-${i}`"
      class="gridster-column"
      :style="columnStyleAt(i)"
    />
    <div
      v-for="(_, i) in rowsArray"
      :key="`row-${i}`"
      class="gridster-row"
      :style="rowStyleAt(i)"
    />
    <slot />
    <GridsterPreview ref="previewRef" />
  </div>
</template>
