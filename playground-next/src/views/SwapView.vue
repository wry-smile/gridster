<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster-next'
import { ExternalLink, Github } from 'lucide-vue-next'
/**
 * SwapView — angular sections/swap. swap + swapWhileDragging toggle.
 */
import { ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 1, y: 0, x: 0, id: 1 },
  { cols: 2, rows: 2, y: 0, x: 2, id: 2 },
  { cols: 1, rows: 1, y: 0, x: 4, id: 3 },
  { cols: 3, rows: 2, y: 1, x: 4, id: 4 },
  { cols: 1, rows: 1, y: 4, x: 5, id: 5 },
  { cols: 1, rows: 1, y: 2, x: 1, id: 6 },
  { cols: 2, rows: 2, y: 5, x: 5, id: 7 },
  { cols: 2, rows: 2, y: 3, x: 2, id: 8 },
  { cols: 2, rows: 1, y: 2, x: 2, id: 9 },
  { cols: 1, rows: 1, y: 3, x: 4, id: 10 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  swap: true,
  swapWhileDragging: false,
  pushItems: false,
  draggable: { enabled: true },
  resizable: { enabled: true },
}

const { updateOptions } = useGridster()
function changedOptions() {
  updateOptions(options)
}
</script>

<template>
  <SectionHeader title="Swap" subtitle="On drop, swap with overlapping item. swapWhileDragging pushes neighbours live." />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/swap"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 flex items-center gap-6">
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
        v-model="options.swapWhileDragging"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Swap While Dragging
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push Items
    </label>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem
        v-for="(item, index) in dashboard"
        :key="item.id"
        v-model:item="dashboard[index]"
      >
        <div class="w-full h-full flex items-center justify-center text-sm text-slate-700">
          #{{ item.id }}
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
