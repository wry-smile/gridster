<script setup lang="ts">
import { ref } from 'vue'
import type { Nullable } from '@wry-smile/utils'
import { useGridsterContext } from '../Gridster/hooks/useGridsterContext'
import type { GridsterItemType } from '../GridsterItem/types/props'
import { setStyleByEl } from '@/utils'

defineOptions({
  name: 'GridsterPreview',
})

const previewElRef = ref<Nullable<HTMLElement>>()

const { gridRenderer } = useGridsterContext()

function previewStyle(item: GridsterItemType | null) {
  if (item) {
    setStyleByEl(previewElRef, 'display', 'block')
    gridRenderer?.updateItem(previewElRef, item)
  }
  else {
    setStyleByEl(previewElRef, 'display', '')
  }
}

defineExpose({
  previewStyle,
})
</script>

<template>
  <div ref="previewElRef" class="gridster-preview" />
</template>

<style>
.gridster-preview {
  position: absolute;
  display: none;
  background-color: rgba(0, 0, 0, 0.15);
}
</style>
