<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { DirTypes, Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ExternalLink, Github } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
/** RtlView — `dirType: DirTypes.RTL` puts the grid in right-to-left layout. */
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 1, x: 2, y: 0 },
  { id: 3, cols: 2, rows: 1, x: 4, y: 0 },
  { id: 4, cols: 1, rows: 1, x: 0, y: 1 },
  { id: 5, cols: 1, rows: 1, x: 1, y: 1 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  dirType: DirTypes.RTL,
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
