<script setup lang="ts">
/**
 * GridsterPreview — Vue3 port of angular-gridster2's `gridster-preview`
 * component. Drives visibility + position of the preview overlay.
 */
import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { GridsterPreview } from './gridsterPreview'
import { GridsterKey } from './injection-keys'

const gridster = inject(GridsterKey, null)
const previewRef = ref<HTMLElement | null>(null)
let bridge: GridsterPreview | null = null

onMounted(() => {
  if (!gridster || !previewRef.value) {
    return
  }
  bridge = new GridsterPreview(previewRef.value, gridster, {
    setStyle(el, name, value) {
      if (value === null || value === '') {
        (el as HTMLElement).style.removeProperty(name)
      }
      else {
        (el as HTMLElement).style.setProperty(name, String(value))
      }
    },
  })
  gridster.setPreviewBridge(bridge)
})

onBeforeUnmount(() => {
  if (gridster) {
    gridster.setPreviewBridge(null! as never)
  }
  bridge = null
})
</script>

<template>
  <div ref="previewRef" class="gridster-preview" />
</template>

<style>
/*
 * angular used `gridster-preview { ... }` because of the tag-based template +
 * ViewEncapsulation.None. Vue template uses `<div class="gridster-preview">`,
 * so we select by class. See `Gridster.vue` / `GridsterItem.vue` for the
 * same migration note.
 */
.gridster-preview {
  position: absolute;
  display: none;
  background: rgba(0, 0, 0, 0.15);
}
</style>
