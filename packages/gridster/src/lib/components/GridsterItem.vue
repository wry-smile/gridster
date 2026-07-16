<script setup lang="ts">
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { computed, toRef, useTemplateRef } from 'vue'
import { useGridsterItem } from '../composables/items/useGridsterItem'
import { provideGridsterItemContext } from '../composables/items/useGridsterItemContext'

const props = defineProps<{
  item: GridsterItemConfig
}>()

const emit = defineEmits<{
  'update:item': [item: GridsterItemConfig]
}>()

const rootRef = useTemplateRef<HTMLElement>('rootRef')
const itemRef = toRef(props, 'item')
provideGridsterItemContext({ item: itemRef })
const {
  itemComponent,
  startResize,
  bringToFront,
  sendToBack,
} = useGridsterItem(itemRef, rootRef, item => emit('update:item', item))

defineExpose({
  get itemComponent() {
    return itemComponent.value
  },
  bringToFront,
  sendToBack,
})

const currentItem = computed(() => itemComponent.value)
const uiState = computed(() => currentItem.value?.uiState.value)
const render = computed(() => currentItem.value?.render)
const itemRenderStyle = computed(() => render.value?.style.value ?? {})
const itemRenderClassMap = computed(() => render.value?.classMap.value ?? {})

const zIndex = computed(() => {
  return uiState.value?.zIndex ?? 1
})

const itemStyle = computed(() => {
  return {
    ...itemRenderStyle.value,
    zIndex: String(zIndex.value),
  }
})

const itemClasses = computed(() => {
  return {
    'gridster-item': true,
    'gridster-item-moving': !!uiState.value?.isMoving,
    'gridster-item-resizing': !!uiState.value?.isResizing,
    ...itemRenderClassMap.value,
  }
})

const resizeEnabled = computed(() => {
  return uiState.value?.resizeEnabled ?? false
})

const handles = computed(() => {
  return uiState.value?.resizableHandles ?? {}
})
</script>

<template>
  <div ref="rootRef" :class="itemClasses" :style="itemStyle">
    <slot />
    <template v-if="resizeEnabled">
      <div
        v-if="handles.s"
        class="gridster-item-resizable-handler handle-s"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.e"
        class="gridster-item-resizable-handler handle-e"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.n"
        class="gridster-item-resizable-handler handle-n"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.w"
        class="gridster-item-resizable-handler handle-w"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.se"
        class="gridster-item-resizable-handler handle-se"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.ne"
        class="gridster-item-resizable-handler handle-ne"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.sw"
        class="gridster-item-resizable-handler handle-sw"
        @mousedown="startResize"
        @touchstart="startResize"
      />
      <div
        v-if="handles.nw"
        class="gridster-item-resizable-handler handle-nw"
        @mousedown="startResize"
        @touchstart="startResize"
      />
    </template>
  </div>
</template>
