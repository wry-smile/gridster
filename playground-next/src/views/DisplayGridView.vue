<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
/** DisplayGridView — always / onDrag&Resize / none */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 2, rows: 2, y: 0, x: 2, id: 2 },
  { cols: 1, rows: 1, y: 0, x: 4, id: 3 },
  { cols: 1, rows: 1, y: 2, x: 5, id: 4 },
  { cols: 1, rows: 1, y: 1, x: 0, id: 5 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  draggable: { enabled: true },
  resizable: { enabled: true },
})
const tick = ref(0)
function changedOptions() {
  tick.value++
}
const optionsForGridster = computed(() => options)
</script>

<template>
  <SectionHeader title="Display Grid" subtitle="Toggle when grid lines show: always / on drag-resize / none." />
  <div class="px-6 py-4 flex items-center gap-6">
    <label class="flex flex-col text-xs text-slate-600 w-56">
      <span class="mb-1">Display grid lines</span>
      <select
        v-model="options.displayGrid"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="always">Always</option>
        <option value="onDrag&Resize">On Drag &amp; Resize</option>
        <option value="none">None</option>
      </select>
    </label>
  </div>
  <GridsterStage>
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
