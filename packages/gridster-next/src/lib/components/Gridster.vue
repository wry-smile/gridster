<script setup lang="ts">
import type { GridsterConfig } from '../core/gridsterConfig'
import { computed, onBeforeUnmount, onMounted, provide, ref, toRef, watch } from 'vue'
import { domRenderer } from '../adapters/domRenderer'
import { Gridster as GridsterCore } from '../core/gridster'
import { GridType } from '../core/gridsterConfig'
import GridsterPreview from './GridsterPreview.vue'
import { GridsterKey } from './injection-keys'

const props = defineProps<{
  options: GridsterConfig
}>()

const rootRef = ref<HTMLElement | null>(null)
const previewRef = ref<InstanceType<typeof GridsterPreview> | null>(null)
const layoutVersion = ref(0)
const optionsRef = toRef(props, 'options')
const placeholder = typeof document === 'undefined' ? ({} as HTMLElement) : document.createElement('div')
const gridster = new GridsterCore(() => optionsRef.value, placeholder, domRenderer)

gridster.onGridChange = () => {
  layoutVersion.value++
}

provide(GridsterKey, gridster)

watch(
  optionsRef,
  () => {
    if (rootRef.value) {
      gridster.applyOptionsEffect()
    }
  },
  { deep: true },
)

onMounted(() => {
  if (!rootRef.value) {
    return
  }
  gridster.setEl(rootRef.value)
  gridster.setPreviewBridge(previewRef.value)
  gridster.init()
})

onBeforeUnmount(() => {
  gridster.onGridChange = null
  gridster.setPreviewBridge(null)
  gridster.destroy()
})

defineExpose({
  $gridster: gridster,
  api: gridster.api,
})

const columnsArray = computed(() => {
  void layoutVersion.value
  return new Array(gridster.gridColumns.length)
})

const rowsArray = computed(() => {
  void layoutVersion.value
  return new Array(gridster.gridRows.length)
})

const rootClasses = computed(() => {
  void layoutVersion.value
  const $options = gridster.$options()
  const classes: Record<string, boolean> = {
    gridster: true,
    mobile: gridster.mobile,
    'display-grid':
      ($options.displayGrid === 'always' && !gridster.mobile)
      || ($options.displayGrid === 'onDrag&Resize' && gridster.dragInProgress),
    gridSize: $options.setGridSize,
  }

  if (!gridster.mobile && !($options.setGridSize && $options.gridType !== GridType.Fit)) {
    classes[$options.gridType] = true
  }

  return classes
})

const columnStyleAt = (i: number) => gridster.gridRenderer.getGridColumnStyle(i)
const rowStyleAt = (i: number) => gridster.gridRenderer.getGridRowStyle(i)
</script>

<template>
  <div ref="rootRef" :class="rootClasses">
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
