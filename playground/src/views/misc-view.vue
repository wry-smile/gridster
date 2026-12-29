<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster'
/** MiscView — keepFixedHeightInMobile + itemValidateCallback + itemAspectRatio. */
import { ref } from 'vue'
import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
}

const rejectLog = ref<string[]>([])
function record(s: string) {
  rejectLog.value.unshift(s)
  if (rejectLog.value.length > 8) rejectLog.value.length = 8
}

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 2, x: 0, y: 0, minItemArea: 4, maxItemArea: 36 },
  { id: 2, cols: 4, rows: 3, x: 2, y: 0 },
  { id: 3, cols: 2, rows: 2, x: 0, y: 2, itemAspectRatio: 2 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  minItemArea: 1,
  maxItemArea: 2500,
  keepFixedHeightInMobile: true,
  keepFixedWidthInMobile: false,
  itemValidateCallback(item: GridsterItemConfig) {
    // Reject any item whose total cols > 6 (forbidden range)
    if (item.cols + item.x > 6) {
      record(`rejected: item exceeds x=${6} (got ${item.x}+${item.cols})`)
      return false
    }
    return true
  },
  draggable: { enabled: true },
  resizable: { enabled: true },
}

const { updateOptions } = useGridster()

function changedOptions() {
  updateOptions(options)
}
</script>

<template>
  <SectionHeader
    title="Misc"
    subtitle="minItemArea / maxItemArea / itemAspectRatio / itemValidateCallback / keepFixedHeightInMobile."
  />

  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">minItemArea</span
      ><input
        v-model.number="options.minItemArea"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex flex-col text-xs text-slate-600"
      ><span class="mb-1">maxItemArea</span
      ><input
        v-model.number="options.maxItemArea"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
    /></label>
    <label class="flex items-center gap-2 text-sm text-slate-700"
      ><input v-model="options.keepFixedHeightInMobile" type="checkbox" @change="changedOptions" />
      keepFixedHeightInMobile</label
    >
    <label class="flex items-center gap-2 text-sm text-slate-700"
      ><input v-model="options.keepFixedWidthInMobile" type="checkbox" @change="changedOptions" />
      keepFixedWidthInMobile</label
    >
  </div>

  <div class="px-6">
    <div class="border border-slate-200 rounded-md bg-white p-3 max-h-32 overflow-auto">
      <div v-if="rejectLog.length === 0" class="text-xs text-slate-400 mb-1">
        No rejected items yet.
      </div>
      <ol class="text-xs font-mono text-red-700 space-y-1">
        <li v-for="(l, i) in rejectLog" :key="i">
          {{ l }}
        </li>
      </ol>
    </div>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem v-for="item in dashboard" :key="item.id" :item="item">
        <div class="w-full h-full flex items-center justify-center text-sm">#{{ item.id }}</div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
