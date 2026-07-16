<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DisplayGrid, Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster-next'
import { ExternalLink, Github, Plus, Trash2 } from 'lucide-vue-next'
/**
 * EmptyCellView — angular sections/emptyCell. enableEmptyCell{Click,
 * ContextMenu, Drop, Drag} + 4 callbacks.
 */
import { ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const lastEvent = ref('(no empty-cell event yet)')
const { addItem: addGridsterItem, removeItem: removeGridsterItem, updateOptions } = useGridster()

function addFromEmptyCell(type: string, item: GridsterItemConfig) {
  const nextId = (dashboard.value.at(-1)?.id ?? 0) + 1
  addGridsterItem({ ...item, id: nextId })
  lastEvent.value = `${type} (${(item as any).x ?? '?'},${(item as any).y ?? '?'})`
}

function emptyCellClick(_e: MouseEvent, item: GridsterItemConfig) {
  addFromEmptyCell('click', item)
}
function emptyCellContextMenu(_e: MouseEvent, item: GridsterItemConfig) {
  addFromEmptyCell('contextmenu', item)
}
function emptyCellDrop(_e: DragEvent, item: GridsterItemConfig) {
  addFromEmptyCell('drop', item)
}
function emptyCellDrag(_e: MouseEvent, item: GridsterItemConfig) {
  addFromEmptyCell('drag', item)
}

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 2, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 2, x: 2, y: 0 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  minCols: 6,
  minRows: 4,
  enableEmptyCellClick: true,
  enableEmptyCellContextMenu: true,
  enableEmptyCellDrop: true,
  enableEmptyCellDrag: true,
  enableOccupiedCellDrop: false,
  emptyCellDragMaxCols: 50,
  emptyCellDragMaxRows: 50,
  emptyCellClickCallback: emptyCellClick,
  emptyCellContextMenuCallback: emptyCellContextMenu,
  emptyCellDropCallback: emptyCellDrop,
  emptyCellDragCallback: emptyCellDrag,
  ignoreMarginInRow: false,
  draggable: { enabled: true },
  resizable: { enabled: true },
}

function changedOptions() {
  updateOptions(options)
}

function addItem() {
  const nextId = (dashboard.value.at(-1)?.id ?? 0) + 1
  addGridsterItem({ id: nextId, x: 0, y: 0, cols: 1, rows: 1 })
}

function removeItem(event: MouseEvent | TouchEvent, item: ItemExtras) {
  event.preventDefault()
  event.stopPropagation()
  removeGridsterItem(item)
}

function dragStartHandler(event: DragEvent) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', 'Drag Me Button')
    event.dataTransfer.dropEffect = 'copy'
  }
}
</script>

<template>
  <SectionHeader title="Empty Cell" subtitle="Click / context-menu / drop / drag on empty cells of the grid." />

  <div class="px-6 pt-4 flex items-center justify-between">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/emptyCell"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
    <code class="text-xs">{{ lastEvent }}</code>
  </div>

  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.enableEmptyCellClick"
      type="checkbox"
      @change="changedOptions"
    > click</label>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.enableEmptyCellContextMenu"
      type="checkbox"
      @change="changedOptions"
    > context menu</label>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.enableEmptyCellDrop"
      type="checkbox"
      @change="changedOptions"
    > drop</label>
    <div
      v-if="options.enableEmptyCellDrop"
      class="inline-flex items-center justify-center h-8 px-3 rounded border border-dashed border-slate-400 bg-white text-sm text-slate-700"
      draggable="true"
      @dragstart="dragStartHandler"
    >
      Drag me!
    </div>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.enableEmptyCellDrag"
      type="checkbox"
      @change="changedOptions"
    > drag</label>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.enableOccupiedCellDrop"
      type="checkbox"
      @change="changedOptions"
    > occupied cell drop</label>
    <label class="flex flex-col gap-1 text-xs text-slate-600">
      <span>Drag Max Cols</span>
      <input
        v-model.number="options.emptyCellDragMaxCols"
        class="h-8 rounded border border-slate-300 px-2 text-sm"
        type="number"
        min="1"
        @change="changedOptions"
      >
    </label>
    <label class="flex flex-col gap-1 text-xs text-slate-600">
      <span>Drag Max Rows</span>
      <input
        v-model.number="options.emptyCellDragMaxRows"
        class="h-8 rounded border border-slate-300 px-2 text-sm"
        type="number"
        min="1"
        @change="changedOptions"
      >
    </label>
    <button
      class="inline-flex h-8 w-8 items-center justify-center rounded bg-slate-900 text-white hover:bg-slate-800"
      aria-label="Add item"
      @click="addItem"
    >
      <Plus :size="16" />
    </button>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem
        v-for="(item, index) in dashboard"
        :key="item.id"
        v-model:item="dashboard[index]"
      >
        <div class="w-full h-full flex items-center justify-center text-sm relative">
          #{{ item.id }}
          <button
            class="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded bg-white/80 text-slate-700 hover:bg-white"
            aria-label="remove"
            @mousedown="removeItem($event, item)"
            @touchstart="removeItem($event, item)"
          >
            <Trash2 :size="13" />
          </button>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
