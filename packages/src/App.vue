<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Gridster, GridsterPropsType } from './components';
import { CompactTypeEnum, DisplayGridEnum, GridTypeEnum } from './components/Gridster/enum';
import { GridsterItemType } from './components/GridsterItem/types/props';
import { GridsterItem } from './components/GridsterItem';
import { at } from '@wry-smile/utils';

const options = reactive<GridsterPropsType>({
  gridType: GridTypeEnum.Fit,
  compactType: CompactTypeEnum.None,
  margin: 10,
  outerMargin: true,
  outerMarginTop: null,
  outerMarginRight: null,
  outerMarginBottom: null,
  outerMarginLeft: null,
  useTransformPositioning: true,
  mobileBreakpoint: 640,
  useBodyForBreakpoint: false,
  minCols: 5,
  maxCols: 100,
  minRows: 5,
  maxRows: 100,
  maxItemCols: 100,
  minItemCols: 1,
  maxItemRows: 100,
  minItemRows: 1,
  maxItemArea: 2500,
  minItemArea: 1,
  defaultItemCols: 1,
  defaultItemRows: 1,
  fixedColWidth: 105,
  fixedRowHeight: 105,
  keepFixedHeightInMobile: false,
  keepFixedWidthInMobile: false,
  scrollSensitivity: 10,
  scrollSpeed: 20,
  enableEmptyCellClick: false,
  enableEmptyCellContextMenu: false,
  enableEmptyCellDrop: false,
  enableEmptyCellDrag: false,
  enableOccupiedCellDrop: false,
  emptyCellDragMaxCols: 50,
  emptyCellDragMaxRows: 50,
  ignoreMarginInRow: false,
  draggable: {
    enabled: true
  },
  resizable: {
    enabled: true
  },
  swap: false,
  pushItems: true,
  disablePushOnDrag: false,
  disablePushOnResize: false,
  pushDirections: { north: true, east: true, south: true, west: true },
  pushResizeItems: false,
  displayGrid: DisplayGridEnum.Always,
  disableWindowResize: false,
  disableWarnings: false,
  scrollToNewItems: false,
})

const items = ref<GridsterItemType[]>([
  { cols: 2, rows: 2, y: 0, x: 2, hasContent: true },
  { cols: 1, rows: 1, y: 0, x: 4 },
  { cols: 1, rows: 1, y: 2, x: 5 },
  { cols: 1, rows: 1, y: 1, x: 0 },
  { cols: 1, rows: 1, y: 1, x: 0 },
])

const handleClick = () => {
  options.compactType = at(Object.values(CompactTypeEnum).sort(), Math.floor(Math.random() * 9))
}
</script>

<template>
  <main class="main">
    <button @click="handleClick">{{ options.compactType }}</button>
    <Gridster :options="options">
      <template v-for="(item, index) in items" :key="index">
        <GridsterItem :item="items[index]" />
      </template>
    </Gridster>
  </main>
</template>

<style>
html,
body,
#app {
  width: 100%;
  height: 100%;
  padding: 0;
  margin: 0;
}

* {
  box-sizing: border-box;
}

.main {
  width: 100%;
  height: 100%;
  padding: 16px;
  background-color: darkgrey;
}

.gridster-item-content {
  background-color: #fff;
  padding: 16px;
}
</style>
