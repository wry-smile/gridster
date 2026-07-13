<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { CompactType, DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github, Plus } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import GridsterItemHolder from '@/components/GridsterItemHolder.vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
/**
 * HomeView — the showcase dashboard page that mirrors angular
 * `sections/home/home.{ts,html}`.
 */
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
  label?: string
  hasContent?: boolean
}

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 2, rows: 2, y: 0, x: 2, id: 2, hasContent: true },
  { cols: 1, rows: 1, y: 0, x: 4, id: 3 },
  { cols: 1, rows: 1, y: 2, x: 5, id: 4 },
  { cols: 1, rows: 1, y: 1, x: 0, id: 5 },
  { cols: 1, rows: 1, y: 1, x: 0, id: 6 },
  { cols: 2, rows: 2, y: 3, x: 5, minItemRows: 2, minItemCols: 2, id: 7, label: 'Min rows & cols = 2' },
  { cols: 2, rows: 2, y: 2, x: 0, maxItemRows: 2, maxItemCols: 2, id: 8, label: 'Max rows & cols = 2' },
  { cols: 2, rows: 1, y: 2, x: 2, dragEnabled: true, resizeEnabled: true, id: 9, label: 'Drag&Resize Enabled' },
  { cols: 1, rows: 1, y: 2, x: 4, dragEnabled: false, resizeEnabled: false, id: 10, label: 'Drag&Resize Disabled' },
  { cols: 1, rows: 1, y: 2, x: 6, id: 11 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  compactType: CompactType.None,
  margin: 10,
  outerMargin: true,
  useTransformPositioning: true,
  mobileBreakpoint: 640,
  useBodyForBreakpoint: false,
  minCols: 1,
  maxCols: 100,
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
  scrollSensitivity: 10,
  scrollSpeed: 20,
  emptyCellDragMaxCols: 50,
  emptyCellDragMaxRows: 50,
  ignoreMarginInRow: false,
  swap: false,
  pushItems: true,
  pushDirections: { north: true, east: true, south: true, west: true },
  pushResizeItems: false,
  displayGrid: DisplayGrid.Always,
  disableWindowResize: false,
  scrollToNewItems: false,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

const tick = ref(0)
function changedOptions() {
  tick.value++
  // re-assign so deep watchers re-trigger in the lib
  Object.assign(options, options)
}

function addItem() {
  const lastId = dashboard.value.at(-1)?.id ?? 0
  dashboard.value.push({ cols: 1, rows: 1, x: 0, y: 0, id: lastId + 1 })
}

function removeItem(_ev: MouseEvent | TouchEvent, item: ItemExtras) {
  dashboard.value.splice(dashboard.value.indexOf(item), 1)
}

const optionsForGridster = computed(() => options)
</script>

<template>
  <SectionHeader
    title="Home"
    subtitle="General demo — toggle grid type, compact, drag/resize from the panel below."
  />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/home"
      target="_blank"
      rel="noreferrer"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> View angular source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Grid Type</span>
      <select
        v-model="options.gridType"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="fit">Fit to screen</option>
        <option value="scrollVertical">Scroll Vertical</option>
        <option value="scrollHorizontal">Scroll Horizontal</option>
        <option value="fixed">Fixed</option>
        <option value="verticalFixed">Vertical Fixed</option>
        <option value="horizontalFixed">Horizontal Fixed</option>
      </select>
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Display grid lines</span>
      <select
        v-model="options.displayGrid"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="always">Always</option>
        <option value="onDrag&Resize">On Drag & Resize</option>
        <option value="none">None</option>
      </select>
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Margin</span>
      <input
        v-model.number="options.margin"
        type="number"
        min="0"
        max="30"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Mobile Breakpoint</span>
      <input
        v-model.number="options.mobileBreakpoint"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Fixed Col Width</span>
      <input
        v-model.number="options.fixedColWidth"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Fixed Row Height</span>
      <input
        v-model.number="options.fixedRowHeight"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.swap"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Swap Items
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push Items
    </label>
    <label v-if="options.draggable" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.draggable.enabled"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Drag Items
    </label>
    <label v-if="options.resizable" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.resizable.enabled"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Resize Items
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushResizeItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push Resize Items
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.outerMargin"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Outer Margin
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.useBodyForBreakpoint"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Use Body Width as Breakpoint
    </label>

    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-700"
      @click="addItem"
    >
      <Plus :size="14" /> Add widget
    </button>
  </div>

  <GridsterStage>
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="item in dashboard"
        :key="item.id"
        :item="item"
      >
        <GridsterItemHolder :item="item" @remove="removeItem" />
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
