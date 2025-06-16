<script setup lang="ts">
import type { GridsterItemType, GridsterPropsType } from '@wry-smile/gridster'
import { IconDelete, IconPlus } from '@arco-design/web-vue/es/icon'
import { CompactTypeEnum, DisplayGridEnum, Gridster, GridsterItem, GridTypeEnum } from '@wry-smile/gridster'
import { reactive, ref } from 'vue'
import FormControl from '../components/FormControl.vue'
import '@wry-smile/gridster/style'

defineOptions({
  name: 'HomeExamples',
})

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
  minCols: 1,
  maxCols: 12,
  minRows: 1,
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
    enabled: true,
  },
  resizable: {
    enabled: true,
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
  enableBoundaryControl: true,
})

const getUUID = () => Number(Math.random().toString().substring(2)).toString(16)

const items = ref<(GridsterItemType & { id: string })[]>([
  { id: getUUID(), cols: 2, rows: 1, y: 0, x: 0 },
  { id: getUUID(), cols: 2, rows: 2, y: 0, x: 2 },
  { id: getUUID(), cols: 1, rows: 1, y: 0, x: 4 },
  { id: getUUID(), cols: 3, rows: 2, y: 1, x: 4 },
  { id: getUUID(), cols: 1, rows: 1, y: 4, x: 5 },
  { id: getUUID(), cols: 1, rows: 1, y: 2, x: 1 },
  { id: getUUID(), cols: 2, rows: 2, y: 5, x: 5 },
  { id: getUUID(), cols: 2, rows: 2, y: 3, x: 2 },
  { id: getUUID(), cols: 2, rows: 1, y: 2, x: 2 },
  { id: getUUID(), cols: 1, rows: 1, y: 3, x: 4 },
  { id: getUUID(), cols: 1, rows: 1, y: 0, x: 6 },
])

const gridsOptions = Object.values(GridTypeEnum).map(value => ({ label: value, value }))
const displayGridOptions = Object.values(DisplayGridEnum).map(value => ({ label: value, value }))

function handleAddItem() {
  items.value.push({ x: 0, y: 0, cols: 1, rows: 1, id: getUUID() })
}

function handleRemoveItem(item: GridsterItemType) {
  const index = items.value.findIndex(temp => temp.id === item.id)
  ~index && items.value.splice(index, 1)
}
</script>

<template>
  <main class="w-full h-full p-4 flex flex-col box-border">
    <section class="relative">
      <AForm :model="options" layout="vertical">
        <ARow :gutter="16">
          <FormControl>
            <AFormItem label="GridType">
              <ASelect v-model="options.gridType" :options="gridsOptions" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="DisplayGrid">
              <ASelect v-model="options.displayGrid" :options="displayGridOptions" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Swap Item">
              <ASwitch v-model="options.swap" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Push Item">
              <ASwitch v-model="options.pushItems" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Drag Item">
              <ASwitch v-model="options.draggable!.enabled" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Resize Item">
              <ASwitch v-model="options.resizable!.enabled" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Push Resize Item">
              <ASwitch v-model="options.pushResizeItems" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Margin">
              <AInputNumber v-model="options.margin" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Outer Margin">
              <ASwitch v-model="options.outerMargin" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Use Body Width as Breakpoint">
              <ASwitch v-model="options.useBodyForBreakpoint" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Use Body Width as Breakpoint">
              <AInputNumber v-model="options.mobileBreakpoint" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Fixed Row Height">
              <AInputNumber v-model="options.fixedRowHeight" />
            </AFormItem>
          </FormControl>
          <FormControl>
            <AFormItem label="Fixed Col Height">
              <AInputNumber v-model="options.fixedColWidth" />
            </AFormItem>
          </FormControl>
        </ARow>
      </AForm>
      <ATooltip content="Add Item">
        <AButton class="!absolute bottom-0 right-0 -translate-full" type="primary" shape="round" @click="handleAddItem">
          <template #icon>
            <IconPlus :size="16" />
          </template>
        </AButton>
      </ATooltip>
    </section>
    <section class="p-2 bg-gray-100 flex-auto box-border">
      <Gridster :options="options">
        <template v-for="(item, index) in items" :key="item.id">
          <GridsterItem v-model:item="items[index]">
            <div class="w-full h-full flex justify-center items-center">
              <AButton type="primary" shape="round" @click="handleRemoveItem(item)">
                <template #icon>
                  <IconDelete :size="16" />
                </template>
              </AButton>
            </div>
          </GridsterItem>
        </template>
      </Gridster>
    </section>
  </main>
</template>

<style scoped></style>
