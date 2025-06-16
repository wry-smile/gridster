<script setup lang="ts">
import type { Nullable } from '@wry-smile/utils'
import type { GridsterItemType } from '../GridsterItem/types/props'
import { useTemplateRef } from 'vue'
import { setStyleByEl } from '@/utils'
import { useGridsterContext } from '../Gridster/hooks/useGridsterContext'

defineOptions({
  name: 'GridsterPreview',
})

const previewElRef = useTemplateRef<Nullable<HTMLElement>>('preview-el-ref')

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
  <div ref="preview-el-ref" class="gridster-preview" />
</template>

<style>
.gridster-preview {
  position: absolute;
  display: none;
  background-color: rgba(0, 0, 0, 0.15);
}
</style>
