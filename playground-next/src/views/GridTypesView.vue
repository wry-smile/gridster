<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
/** GridTypesView — 6 GridType variants. */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 2, rows: 1, y: 0, x: 2, id: 2 },
  { cols: 1, rows: 1, y: 0, x: 4, id: 3 },
  { cols: 1, rows: 1, y: 1, x: 0, id: 4 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  fixedColWidth: 100,
  fixedRowHeight: 100,
  draggable: { enabled: true },
  resizable: { enabled: true },
})
const tick = ref(0)
function changedOptions() {
  tick.value++
}
const optionsForGridster = computed<GridsterConfig>(() => {
  void tick.value
  return {
    ...options,
    draggable: options.draggable ? { ...options.draggable } : undefined,
    resizable: options.resizable ? { ...options.resizable } : undefined,
  }
})
</script>

<template>
  <SectionHeader title="Grid Types" subtitle="fit / scrollVertical / scrollHorizontal / fixed / verticalFixed / horizontalFixed" />
  <div class="px-6 py-4 flex items-center gap-4">
    <label class="flex flex-col text-xs text-slate-600 w-56">
      <span class="mb-1">gridType</span>
      <select
        v-model="options.gridType"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="fit">fit</option>
        <option value="scrollVertical">scrollVertical</option>
        <option value="scrollHorizontal">scrollHorizontal</option>
        <option value="fixed">fixed</option>
        <option value="verticalFixed">verticalFixed</option>
        <option value="horizontalFixed">horizontalFixed</option>
      </select>
    </label>
  </div>
  <GridsterStage height="640px">
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="item in dashboard"
        :key="item.id"
        :item="item"
      >
        <div class="w-full h-full flex items-center justify-center text-sm">
          #{{ item.id }}
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
