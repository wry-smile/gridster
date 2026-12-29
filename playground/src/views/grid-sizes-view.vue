<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster'
/** GridSizesView — minCols/maxCols/minRows/maxRows + fixedColWidth/fixedRowHeight. */
import { ref } from 'vue'
import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
}

const dashboard = ref<ItemExtras[]>([
  { cols: 1, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 1, rows: 1, y: 0, x: 1, id: 2 },
  { cols: 1, rows: 1, y: 0, x: 2, id: 3 },
  { cols: 1, rows: 1, y: 1, x: 0, id: 4 },
  { cols: 1, rows: 1, y: 1, x: 1, id: 5 },
  { cols: 1, rows: 1, y: 1, x: 2, id: 6 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  minCols: 6,
  maxCols: 6,
  minRows: 4,
  maxRows: 4,
  fixedColWidth: 105,
  fixedRowHeight: 105,
  draggable: { enabled: true },
  resizable: { enabled: true },
}
const { updateOptions } = useGridster()
function changedOptions() {
  updateOptions(options)
}
</script>

<template>
  <SectionHeader title="Grid Sizes" subtitle="min/max rows &amp; cols and fixed pixel sizes." />
  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">minCols</span
      ><input
        v-model.number="options.minCols"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">maxCols</span
      ><input
        v-model.number="options.maxCols"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">minRows</span
      ><input
        v-model.number="options.minRows"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">maxRows</span
      ><input
        v-model.number="options.maxRows"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">fixedColWidth</span
      ><input
        v-model.number="options.fixedColWidth"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">fixedRowHeight</span
      ><input
        v-model.number="options.fixedRowHeight"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
  </div>
  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem v-for="item in dashboard" :key="item.id" :item="item">
        <div class="w-full h-full flex items-center justify-center text-sm">#{{ item.id }}</div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
