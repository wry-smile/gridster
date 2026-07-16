<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { CompactType, Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster-next'
import { ExternalLink, Github, Plus } from 'lucide-vue-next'
/**
 * CompactView — angular sections/compact. Switch between the 13 compactType
 * options.
 */
import { ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
}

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
  { cols: 1, rows: 1, y: 0, x: 6, id: 11 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  compactType: CompactType.None,
  maxCols: 10,
  maxRows: 10,
  pushItems: true,
  draggable: { enabled: true },
  resizable: { enabled: true },
}

const { addItem: addGridsterItem, removeItem: removeGridsterItem, updateOptions } = useGridster()
function changedOptions() {
  updateOptions(options)
}
function addItem() {
  const lastId = dashboard.value.at(-1)?.id ?? 0
  addGridsterItem({ cols: 1, rows: 1, x: 0, y: 0, id: lastId + 1 })
}
function removeItem(_e: MouseEvent | TouchEvent, item: ItemExtras) {
  removeGridsterItem(item)
}

</script>

<template>
  <SectionHeader title="Compact" subtitle="13 compactType variants: none / up / left / 4-way diagonals / compactGrid" />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/compact"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 flex items-end gap-4">
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Compact Type</span>
      <select
        v-model="options.compactType"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="none">None</option>
        <option value="compactUp">Compact Up</option>
        <option value="compactLeft">Compact Left</option>
        <option value="compactLeft&Up">Compact Left &amp; Up</option>
        <option value="compactUp&Left">Compact Up &amp; Left</option>
        <option value="compactRight">Compact Right</option>
        <option value="compactUp&Right">Compact Up &amp; Right</option>
        <option value="compactRight&Up">Compact Right &amp; Up</option>
        <option value="compactDown">Compact Down</option>
        <option value="compactDown&Left">Compact Down &amp; Left</option>
        <option value="compactLeft&Down">Compact Left &amp; Down</option>
        <option value="compactDown&Right">Compact Down &amp; Right</option>
        <option value="compactRight&Down">Compact Right &amp; Down</option>
        <option value="compactGrid">Compact Grid</option>
      </select>
    </label>

    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-700"
      @click="addItem"
    >
      <Plus :size="14" /> Add widget
    </button>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem
        v-for="(item, index) in dashboard"
        :key="item.id"
        v-model:item="dashboard[index]"
      >
        <div class="w-full h-full flex items-center justify-center">
          <button
            class="p-2 hover:bg-red-100 text-red-600 rounded"
            aria-label="remove"
            @mousedown="removeItem($event, item)"
            @touchstart="removeItem($event, item)"
          >
            ×
          </button>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
