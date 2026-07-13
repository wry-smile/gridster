<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github, Plus } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
/**
 * PushView — angular sections/push. Toggle pushItems / pushDirections /
 * disablePush* / pushResizeItems.
 */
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

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  pushItems: true,
  pushDirections: { north: true, east: true, south: true, west: true },
  pushResizeItems: false,
  swap: false,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

const tick = ref(0)
function changedOptions() {
  tick.value++
}

function addItem() {
  const lastId = dashboard.value.at(-1)?.id ?? 0
  dashboard.value.push({ cols: 1, rows: 1, x: 0, y: 0, id: lastId + 1 })
}
function removeItem(_e: MouseEvent | TouchEvent, item: ItemExtras) {
  dashboard.value.splice(dashboard.value.indexOf(item), 1)
}

const optionsForGridster = computed<GridsterConfig>(() => {
  void tick.value
  return {
    ...options,
    pushDirections: options.pushDirections ? { ...options.pushDirections } : undefined,
    draggable: options.draggable ? { ...options.draggable } : undefined,
    resizable: options.resizable ? { ...options.resizable } : undefined,
  }
})
</script>

<template>
  <SectionHeader title="Push" subtitle="pushItems, pushDirections, disablePushOnDrag/Resize, pushResizeItems" />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/push"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push Items
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.disablePushOnDrag"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Disable Push On Drag
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.disablePushOnResize"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Disable Push On Resize
    </label>
    <label v-if="options.pushDirections" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushDirections.north"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push North
    </label>
    <label v-if="options.pushDirections" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushDirections.east"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push East
    </label>
    <label v-if="options.pushDirections" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushDirections.south"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push South
    </label>
    <label v-if="options.pushDirections" class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushDirections.west"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push West
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.pushResizeItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Push Resize Items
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
