<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import {
  CompactType,
  DisplayGrid,
  Gridster,
  GridsterItem,
  GridType,
  useGridster,
} from '@wry-smile/gridster'
import { RotateCcw } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
import '@wry-smile/gridster/styles.css'

interface ConflictItem extends GridsterItemConfig {
  id: string
  label: string
  note?: string
}

const initialItems: ConflictItem[] = [
  { id: 'item-1', label: 'Overview', note: 'A target: x0 y0 8x4', x: 0, y: 0, cols: 8, rows: 4 },
  {
    id: 'item-2',
    label: 'KPI strip',
    note: 'A source: drag left over Overview',
    x: 8,
    y: 0,
    cols: 8,
    rows: 2,
  },
  { id: 'item-3', label: 'Alerts', x: 16, y: 0, cols: 8, rows: 2 },
  { id: 'item-4', label: 'Efficiency', note: 'B upper block', x: 8, y: 2, cols: 8, rows: 2 },
  { id: 'item-5', label: 'Tasks', x: 16, y: 2, cols: 8, rows: 2 },
  {
    id: 'item-6',
    label: 'Large content area',
    note: 'B source: drag upward over top area',
    x: 0,
    y: 4,
    cols: 16,
    rows: 5,
  },
  { id: 'item-7', label: 'Side rail', x: 16, y: 4, cols: 8, rows: 5 },
]

const options: GridsterConfig = {
  compactType: CompactType.None,
  gridType: GridType.ScrollVertical,
  displayGrid: DisplayGrid.Always,
  disableAutoPositionOnConflict: false,
  pushItems: false,
  pushResizeItems: false,
  swap: false,
  setGridSize: false,
  minCols: 24,
  minRows: 9,
  maxCols: 24,
  maxRows: 20,
  draggable: {
    enabled: true,
    delayStart: 100,
    dragHandleClass: 'overlap-drag-handle',
    ignoreContentClass: 'overlap-item-content',
  },
  resizable: {
    enabled: true,
    delayStart: 50,
  },
}

const gridster = useGridster(options)
const items = gridster.items
const lastEvent = ref('ready')

gridster.setItems(structuredClone(initialItems))

gridster.onDragStart(({ item }) => {
  lastEvent.value = `drag-start: ${(item as ConflictItem).id} (${item.x},${item.y})`
})

gridster.onDragStop(({ item }) => {
  lastEvent.value = `drag-stop: ${(item as ConflictItem).id} (${item.x},${item.y})`
})

gridster.onItemChange(({ item }) => {
  lastEvent.value = `change: ${(item as ConflictItem).id} (${item.x},${item.y})`
})

const snapshot = computed(() => {
  return items.value.map((item) => ({
    id: (item as ConflictItem).id,
    x: item.x,
    y: item.y,
    cols: item.cols,
    rows: item.rows,
  }))
})

function reset() {
  gridster.setItems(structuredClone(initialItems))
  lastEvent.value = 'reset'
}

function itemClass(item: GridsterItemConfig) {
  const id = (item as ConflictItem).id
  return {
    'border-rose-500 bg-rose-50 text-rose-950': id === 'item-1',
    'border-sky-500 bg-sky-50 text-sky-950': id === 'item-2' || id === 'item-6',
    'border-amber-500 bg-amber-50 text-amber-950': id === 'item-4',
    'border-slate-300 bg-white text-slate-700': !['item-1', 'item-2', 'item-4', 'item-6'].includes(
      id,
    ),
  }
}
</script>

<template>
  <SectionHeader
    title="Overlap Conflict"
    subtitle="Dashboard-shaped reproduction sandbox from gridster-overlap-conflict-behavior.md."
  />

  <div class="px-6 py-4 flex flex-wrap items-center gap-3 border-b border-slate-200">
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @click="reset"
    >
      <RotateCcw :size="14" /> Reset
    </button>
    <span class="text-xs font-mono text-slate-500">{{ lastEvent }}</span>
    <span class="ml-auto text-xs text-slate-500">
      24 cols · scrollVertical · push=false · pushResize=false · swap=false · compact=none ·
      allowMultiLayer=false
    </span>
  </div>

  <div class="grid grid-cols-[minmax(0,1fr)_320px] gap-4 px-6 py-4">
    <GridsterStage height="720px" :padded="false">
      <Gridster>
        <GridsterItem v-for="item in items" :key="(item as ConflictItem).id" :item="item">
          <div class="h-full border-2 p-2 flex flex-col gap-1" :class="itemClass(item)">
            <div class="overlap-item-content flex min-h-0 flex-1 flex-col gap-1">
              <div class="flex items-center justify-between gap-2">
                <strong class="text-xs sm:text-sm">{{ (item as ConflictItem).label }}</strong>
                <span class="font-mono text-[11px]">x{{ item.x }} y{{ item.y }}</span>
              </div>
              <p class="text-xs opacity-75">
                {{ (item as ConflictItem).note || `${item.cols} x ${item.rows}` }}
              </p>
            </div>
            <button
              class="overlap-drag-handle mt-auto w-full rounded border border-current/30 px-2 py-1 text-xs font-medium hover:bg-black/5"
              type="button"
            >
              drag handle
            </button>
          </div>
        </GridsterItem>
      </Gridster>
    </GridsterStage>

    <aside class="border border-slate-200 rounded-md bg-white overflow-hidden">
      <div class="px-3 py-2 border-b border-slate-200 text-sm font-medium text-slate-700">
        Reproduction
      </div>
      <div class="m-3 space-y-3 text-xs text-slate-600">
        <section class="rounded border border-slate-200 p-2">
          <h3 class="mb-1 text-sm font-medium text-slate-800">Case A</h3>
          <p>
            Drag <b>item-2 / KPI strip</b> left until it overlaps <b>item-1 / Overview</b>, then
            release.
          </p>
        </section>
        <section class="rounded border border-slate-200 p-2">
          <h3 class="mb-1 text-sm font-medium text-slate-800">Case B</h3>
          <p>Drag <b>item-6 / Large content area</b> upward over the top blocks, then release.</p>
        </section>
      </div>
      <pre
        class="m-3 p-3 rounded bg-slate-950 text-slate-100 text-xs overflow-auto max-h-[420px]"
        >{{ snapshot }}</pre>
    </aside>
  </div>
</template>
