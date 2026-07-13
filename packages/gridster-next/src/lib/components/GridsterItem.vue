<script setup lang="ts">
import type { GridsterItemConfig } from '../core/gridsterItemConfig'
import { computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { domRenderer } from '../adapters/domRenderer'
import { GridsterItem as GridsterItemCore } from '../core/gridsterItem'
import { GridsterKey } from './injection-keys'

const props = defineProps<{
  item: GridsterItemConfig
}>()

const emit = defineEmits<{
  'item-init': [payload: { item: GridsterItemConfig, itemComponent: GridsterItemCore }]
  'item-change': [payload: { item: GridsterItemConfig, itemComponent: GridsterItemCore }]
  'item-resize': [payload: { item: GridsterItemConfig, itemComponent: GridsterItemCore }]
}>()

const gridster = inject(GridsterKey)
if (!gridster) {
  throw new Error('GridsterItem must be used inside <Gridster>.')
}

const rootRef = ref<HTMLElement | null>(null)
const itemComponent = shallowRef<GridsterItemCore | null>(null)
const renderVersion = ref(0)
let lastItemSnapshot: GridsterItemConfig = { ...props.item }

onMounted(() => {
  if (!rootRef.value) {
    return
  }
  const component = new GridsterItemCore({
    item: props.item,
    gridster,
    el: rootRef.value,
    renderer: domRenderer,
  })
  component.onItemInit = (payload) => {
    emit('item-init', payload)
    renderVersion.value++
  }
  component.onItemChange = payload => emit('item-change', payload)
  component.onItemResize = (payload) => {
    emit('item-resize', payload)
    renderVersion.value++
  }
  component.onStateChange = () => {
    renderVersion.value++
  }
  component.resize.onToggle = () => {
    renderVersion.value++
  }
  itemComponent.value = component
  gridster.addItem(component)
})

onBeforeUnmount(() => {
  if (itemComponent.value) {
    itemComponent.value.destroy()
    itemComponent.value = null
  }
})

watch(
  () => ({ ...props.item }),
  (newItemSnapshot) => {
    const component = itemComponent.value
    if (!component) {
      lastItemSnapshot = { ...newItemSnapshot }
      return
    }
    component.setItem(props.item)
    if (component.init) {
      component.checkItemChanges(newItemSnapshot, lastItemSnapshot)
      component.setSize()
    }
    else {
      gridster.calculateLayout$.next()
    }
    lastItemSnapshot = { ...newItemSnapshot }
    renderVersion.value++
  },
  { deep: false },
)

defineExpose({
  get itemComponent() {
    return itemComponent.value
  },
  bringToFront(offset = 1) {
    itemComponent.value?.bringToFront(offset)
    renderVersion.value++
  },
  sendToBack(offset = 1) {
    itemComponent.value?.sendToBack(offset)
    renderVersion.value++
  },
})

function startResize(e: MouseEvent | TouchEvent) {
  itemComponent.value?.resize.dragStartDelay(e)
}

const zIndex = computed(() => {
  void renderVersion.value
  return itemComponent.value?.getZIndex() ?? 1
})

const itemClasses = computed(() => {
  void renderVersion.value
  return {
    'gridster-item': true,
    'gridster-item-moving': !!itemComponent.value?.isMoving,
    'gridster-item-resizing': !!itemComponent.value?.isResizing,
  }
})

const resizeEnabled = computed(() => {
  void renderVersion.value
  return itemComponent.value?.resize.resizeEnabled ?? false
})

const handles = computed(() => {
  void renderVersion.value
  return itemComponent.value?.resize.resizableHandles ?? {}
})
</script>

<template>
  <div ref="rootRef" :class="itemClasses" :style="{ zIndex }">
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
