<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { DisplayGridEnum, GridTypeEnum } from '@wry-smile/gridster'
import '@wry-smile/gridster/style'

defineOptions({
  name: 'ApiExamples',
})

const options = reactive({
  gridType: GridTypeEnum.Fit,
  displayGrid: DisplayGridEnum.Always,
  pushItems: true,
  draggable: {
    enabled: true,
  },
  resizable: {
    enabled: true,
  },
})

const dashboard = ref([
  { cols: 2, rows: 1, y: 0, x: 0 },
  { cols: 2, rows: 2, y: 0, x: 2 },
  { cols: 1, rows: 1, y: 0, x: 4 },
  { cols: 3, rows: 2, y: 1, x: 4 },
  { cols: 1, rows: 1, y: 4, x: 5 },
  { cols: 1, rows: 1, y: 2, x: 1 },
  { cols: 2, rows: 2, y: 5, x: 5 },
  { cols: 2, rows: 2, y: 3, x: 2 },
  { cols: 2, rows: 1, y: 2, x: 2 },
  { cols: 1, rows: 1, y: 3, x: 4 },
  { cols: 1, rows: 1, y: 0, x: 6 },
])
</script>

<template>
</template>
