<script setup lang="ts">
import { ref } from 'vue';
import { GridsterItem } from '../Gridster/types/props';
import { Nullable } from '@wry-smile/utils'
import { setStyleByEl } from '../Gridster/utils';
import { useGridsterContext } from '../Gridster/hooks/useGridsterContext';

const previewElRef = ref<Nullable<HTMLElement>>()

const { gridRenderer } = useGridsterContext()

function previewStyle(item: GridsterItem | null) {
  if (item) {
    setStyleByEl(previewElRef, 'display', 'block')
    gridRenderer.updateItem(previewElRef, item,)
  } else {
    setStyleByEl(previewElRef, 'display', '')
  }
}

defineExpose({
  previewStyle
})
</script>

<template>
  <div ref="previewElRef" class="gridster-preview"></div>
</template>


<style scoped>
.gridster-preview {
  position: absolute;
  display: none;
  background-color: rgba(0, 0, 0, 0.15);
}
</style>
