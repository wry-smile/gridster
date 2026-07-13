<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DirTypes, DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
/** RtlView — `dirType: DirTypes.RTL` puts the grid in right-to-left layout. */
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 2, x: 2, y: 0 },
  { id: 3, cols: 1, rows: 1, x: 4, y: 0 },
  { id: 4, cols: 1, rows: 1, x: 5, y: 2 },
  { id: 5, cols: 1, rows: 1, x: 0, y: 1 },
  { id: 6, cols: 1, rows: 1, x: 0, y: 1 },
  { id: 7, cols: 2, rows: 2, x: 5, y: 3, minItemRows: 2, minItemCols: 2, label: 'Min rows & cols = 2' },
  { id: 8, cols: 2, rows: 2, x: 0, y: 2, maxItemRows: 2, maxItemCols: 2, label: 'Max rows & cols = 2' },
  { id: 9, cols: 2, rows: 1, x: 2, y: 2, dragEnabled: true, resizeEnabled: true, label: 'Drag&Resize Enabled' },
  { id: 10, cols: 1, rows: 1, x: 4, y: 2, dragEnabled: false, resizeEnabled: false, label: 'Drag&Resize Disabled' },
  { id: 11, cols: 1, rows: 1, x: 6, y: 2 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  dirType: DirTypes.RTL,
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

function syncBodyDirection(dirType: GridsterConfig['dirType']) {
  if (dirType === DirTypes.RTL) {
    document.body.setAttribute('dir', 'rtl')
  }
  else {
    document.body.removeAttribute('dir')
  }
}

onMounted(() => {
  syncBodyDirection(options.dirType ?? DirTypes.LTR)
})

watch(
  () => options.dirType,
  dirType => syncBodyDirection(dirType ?? DirTypes.LTR),
)

onBeforeUnmount(() => {
  document.body.removeAttribute('dir')
})
</script>

<template>
  <SectionHeader title="RTL" subtitle="Right-to-left direction. Items lay out starting from the right edge." />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/rtl"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 flex items-center gap-3">
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.dirType"
        type="radio"
        value="ltr"
        @change="changedOptions"
      > LTR
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input
        v-model="options.dirType"
        type="radio"
        value="rtl"
        @change="changedOptions"
      > RTL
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
