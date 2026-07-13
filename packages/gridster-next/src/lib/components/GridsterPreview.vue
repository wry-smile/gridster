<script setup lang="ts">
import type { GridsterItemConfig } from '../core/gridsterItemConfig'
import { inject, onMounted, ref } from 'vue'
import { domRenderer } from '../adapters/domRenderer'
import { GridsterKey } from './injection-keys'

const gridster = inject(GridsterKey)
const rootRef = ref<HTMLElement | null>(null)

function previewStyle(item: GridsterItemConfig | null): void {
  if (!gridster || !rootRef.value) {
    return
  }
  if (item) {
    domRenderer.setStyle(rootRef.value, 'display', 'block')
    gridster.gridRenderer.updateItem(rootRef.value, item, domRenderer)
  }
  else {
    domRenderer.setStyle(rootRef.value, 'display', '')
  }
}

onMounted(() => {
  previewStyle(null)
})

defineExpose({
  previewStyle,
})
</script>

<template>
  <div ref="rootRef" class="gridster-preview" />
</template>
