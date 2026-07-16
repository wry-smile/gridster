<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster-next'
/** GridMarginsView — margin / outerMargin / outerMarginTop/Right/Bottom/Left. */
import { ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 2, rows: 2, y: 0, x: 2, id: 2 },
  { cols: 1, rows: 1, y: 0, x: 4, id: 3 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  margin: 10,
  outerMargin: true,
  outerMarginTop: null,
  outerMarginRight: null,
  outerMarginBottom: null,
  outerMarginLeft: null,
  draggable: { enabled: true },
  resizable: { enabled: true },
}
const { updateOptions } = useGridster()
function changedOptions() {
  updateOptions(options)
}
</script>

<template>
  <SectionHeader title="Grid Margins" subtitle="margin (between items) + outerMargin* (around edges)." />
  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">margin</span>
      <input
        v-model.number="options.margin"
        type="number"
        min="0"
        max="40"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.outerMargin"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Outer Margin
    </label>
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">outerMarginTop</span>
      <input
        v-model.number="options.outerMarginTop"
        type="number"
        placeholder="null"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">outerMarginBottom</span>
      <input
        v-model.number="options.outerMarginBottom"
        type="number"
        placeholder="null"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">outerMarginLeft</span>
      <input
        v-model.number="options.outerMarginLeft"
        type="number"
        placeholder="null"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">outerMarginRight</span>
      <input
        v-model.number="options.outerMarginRight"
        type="number"
        placeholder="null"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>
  </div>
  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem
        v-for="(item, index) in dashboard"
        :key="item.id"
        v-model:item="dashboard[index]"
      >
        <div class="w-full h-full flex items-center justify-center text-sm">
          #{{ item.id }}
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
