<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ExternalLink, Github } from 'lucide-vue-next'
/**
 * EmptyCellView — angular sections/emptyCell. enableEmptyCell{Click,
 * ContextMenu, Drop, Drag} + 4 callbacks.
 */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const lastEvent = ref('(no empty-cell event yet)')

function emptyCellClick(_e: MouseEvent, item: GridsterItemConfig) {
  lastEvent.value = `click (${(item as any).x ?? '?'},${(item as any).y ?? '?'})`
}
function emptyCellContextMenu(_e: MouseEvent, item: GridsterItemConfig) {
  lastEvent.value = `contextmenu (${(item as any).x ?? '?'},${(item as any).y ?? '?'})`
}
function emptyCellDrop(_e: DragEvent, item: GridsterItemConfig) {
  lastEvent.value = `drop (${(item as any).x ?? '?'},${(item as any).y ?? '?'})`
}
function emptyCellDrag(_e: MouseEvent, item: GridsterItemConfig) {
  lastEvent.value = `drag (${(item as any).x ?? '?'},${(item as any).y ?? '?'})`
}

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 2, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 2, x: 2, y: 0 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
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
})

const tick = ref(0)
function changedOptions() {
  tick.value++
}
const optionsForGridster = computed(() => options)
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
