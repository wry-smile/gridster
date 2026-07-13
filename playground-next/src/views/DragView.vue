<script setup lang="ts">
import type { Draggable, GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github, Plus } from 'lucide-vue-next'
/**
 * DragView — mirrors angular sections/drag. Focuses on draggable config
 * callbacks: start / stop / dropOverItemsCallback, plus delayStart +
 * ignoreContent + boundary control + scroll disabling.
 */
import { computed, reactive, ref } from 'vue'
import GridsterItemHolder from '@/components/GridsterItemHolder.vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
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

const lastEvent = ref<string>('(no drag events yet — check console & last event line)')

function eventStart(item: GridsterItemConfig, _itemComponent: unknown, _event: MouseEvent) {
  console.warn('eventStart', item)
  lastEvent.value = `start: item #${(item as any).id}`
}
function eventStop(item: GridsterItemConfig, _itemComponent: unknown, _event: MouseEvent) {
  console.warn('eventStop', item)
  lastEvent.value = `stop: item #${(item as any).id}`
}
function overlapEvent(source: GridsterItemConfig, target: GridsterItemConfig, _grid: unknown) {
  console.warn('overlap', source, target)
  lastEvent.value = `overlap: ${(source as any).id} -> ${(target as any).id}`
}

const options = reactive<GridsterConfig & { draggable: Draggable }>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  pushItems: true,
  swap: false,
  draggable: {
    delayStart: 0,
    enabled: true,
    ignoreContentClass: 'gridster-item-content',
    ignoreContent: false,
    dragHandleClass: 'drag-handler',
    stop: eventStop,
    start: eventStart,
    dropOverItems: false,
    dropOverItemsCallback: overlapEvent,
  },
  resizable: {
    enabled: true,
  },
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
    draggable: {
      ...options.draggable,
    },
    resizable: options.resizable ? { ...options.resizable } : undefined,
  }
})
</script>

<template>
  <SectionHeader
    title="Drag"
    subtitle="Hooks: start / stop / dropOverItemsCallback. delayStart, ignoreContent, boundary control."
  />

  <div class="px-6 pt-4 flex items-center justify-between">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/drag"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
    <div class="text-xs text-slate-500 font-mono">
      {{ lastEvent }}
    </div>
  </div>

  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Grid Type</span>
      <select
        v-model="options.gridType"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
        <option value="fit">fit</option>
        <option value="scrollVertical">scrollVertical</option>
        <option value="scrollHorizontal">scrollHorizontal</option>
        <option value="fixed">fixed</option>
      </select>
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.draggable.enabled"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Drag Items
    </label>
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
        v-model="options.draggable.dropOverItems"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Allow Drop Over Items
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.draggable.ignoreContent"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Ignore Content
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.disableScrollVertical"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Disable Vertical Scroll
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.disableScrollHorizontal"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Disable Horizontal Scroll
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.enableBoundaryControl"
        type="checkbox"
        class="rounded"
        @change="changedOptions"
      > Enable Boundary Control
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Delay Start (ms)</span>
      <input
        v-model.number="options.draggable.delayStart"
        type="number"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Drag Handle Class</span>
      <input
        v-model="options.draggable.dragHandleClass"
        type="text"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
    </label>

    <label class="flex flex-col text-xs text-slate-600">
      <span class="mb-1">Ignore Content Class</span>
      <input
        v-model="options.draggable.ignoreContentClass"
        type="text"
        class="border border-slate-300 rounded px-2 py-1 text-sm"
        @change="changedOptions"
      >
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
        <GridsterItemHolder
          :item="item"
          show-drag-handle
          @remove="removeItem"
        />
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
