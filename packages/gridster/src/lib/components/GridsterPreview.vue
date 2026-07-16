<script setup lang="ts">
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { computed } from 'vue'
import { createGridsterRender } from '../adapters/vueRenderer'
import { useGridsterStore } from '../composables/store/useGridsterStore'

const gridster = useGridsterStore()
const render = createGridsterRender({ style: { display: '' }, classMap: {} })

function previewStyle(item: GridsterItemConfig | null): void {
  if (item) {
    render.setStyle('display', 'block')
    gridster.modules.gridRenderer.updateItem(render, item)
  }
  else {
    render.setStyle('display', '')
  }
}

const previewStyles = computed(() => render.style.value)

defineExpose({
  previewStyle,
})
</script>

<template>
  <div class="gridster-preview" :style="previewStyles" />
</template>
