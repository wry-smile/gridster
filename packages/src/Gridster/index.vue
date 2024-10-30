<script setup lang="ts">
import type { GridsterPropsType } from './types/props'
import GridsterPreview from '../GridsterPreview/index.vue'
import { createGridsterContext } from './hooks/useGridsterContext'
import { useGridsterInstance } from './hooks/useGridsterInstance'

defineOptions({
  name: 'Gridster',
})

const props = defineProps<{ options: GridsterPropsType }>()

const { gridColumns, gridRows, gridster } = useGridsterInstance(props)
const { gridRenderer } = gridster

createGridsterContext(gridster)

defineExpose(gridster.$options.api)
</script>

<template>
  <!-- eslint-disable-next-line vue/no-unused-refs -->
  <div ref="gridster-el-ref" class="gridster">
    <div
      v-for="(_, columnIndex) in gridColumns" :key="columnIndex" class="gridster-column"
      :style="gridRenderer?.getGridColumnStyle(columnIndex)"
    />
    <div
      v-for="(_, rowIndex) in gridRows" :key="rowIndex" class="gridster-row"
      :style="gridRenderer?.getGridRowStyle(rowIndex)"
    />
    <slot />
    <!-- eslint-disable-next-line vue/no-unused-refs -->
    <GridsterPreview ref="preview-style-el-ref" />
  </div>
</template>

<style lang="css">
.gridster {
  position: relative;
  box-sizing: border-box;
  background: grey;
  width: 100%;
  height: 100%;
  user-select: none;
  display: block;
}

.gridster.fit {
  overflow-x: hidden;
  overflow-y: hidden;
}

.gridster.scrollVertical {
  overflow-x: hidden;
  overflow-y: auto;
}

.gridster.scrollHorizontal {
  overflow-x: auto;
  overflow-y: hidden;
}

.gridster.fixed {
  overflow: auto;
}

.gridster.mobile {
  overflow-x: hidden;
  overflow-y: auto;
}

.gridster.mobile .gridster-item {
  position: relative;
}

.gridster.gridSize {
  height: initial;
  width: initial;
}

.gridster.gridSize.fit {
  height: 100%;
  width: 100%;
}

.gridster .gridster-column,
.gridster .gridster-row {
  position: absolute;
  display: none;
  transition: 0.3s;
  box-sizing: border-box;
}

.gridster.display-grid .gridster-column,
.gridster.display-grid .gridster-row {
  display: block;
}

.gridster .gridster-column {
  border-left: 1px solid white;
  border-right: 1px solid white;
}

.gridster .gridster-row {
  border-top: 1px solid white;
  border-bottom: 1px solid white;
}
</style>
