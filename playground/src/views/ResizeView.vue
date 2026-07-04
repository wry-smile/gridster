<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ExternalLink, Github } from 'lucide-vue-next'
/**
 * ResizeView — angular sections/resize. Toggle resizable handles + itemAspectRatio.
 */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { cols: 4, rows: 4, y: 0, x: 0, id: 1, itemAspectRatio: 4 / 3 },
  { cols: 2, rows: 2, y: 0, x: 4, id: 2 },
  { cols: 2, rows: 2, y: 2, x: 4, id: 3 },
  { cols: 2, rows: 2, y: 4, x: 0, id: 4, itemAspectRatio: 1 },
  { cols: 2, rows: 2, y: 4, x: 2, id: 5 },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  itemAspectRatio: null,
  draggable: { enabled: true },
  resizable: {
    enabled: true,
    handles: {
      s: true,
      e: true,
      n: true,
      w: true,
      se: true,
      ne: true,
      sw: true,
      nw: true,
    },
  },
})

const tick = ref(0)
function changedOptions() {
  tick.value++
}
function setHandle(h: 's' | 'e' | 'n' | 'w' | 'se' | 'ne' | 'sw' | 'nw') {
  return (e: Event) => {
    if (!options.resizable)
      return
    options.resizable.handles[h] = (e.target as HTMLInputElement).checked
    changedOptions()
  }
}

const optionsForGridster = computed(() => options)
</script>

<template>
  <SectionHeader title="Resize" subtitle="8 resize handles + itemAspectRatio per item." />

  <div class="px-6 pt-4">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/resize"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 space-y-3">
    <div class="flex items-center gap-6">
      <label class="flex items-center gap-2 text-sm text-slate-700">
        <input
          v-model="options.resizable!.enabled"
          type="checkbox"
          class="rounded"
          @change="changedOptions"
        > Resize Items
      </label>
    </div>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span class="text-xs text-slate-500 font-medium uppercase tracking-wider">Handles:</span>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.s"
        @change="setHandle('s')"
      >s</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.e"
        @change="setHandle('e')"
      >e</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.n"
        @change="setHandle('n')"
      >n</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.w"
        @change="setHandle('w')"
      >w</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.se"
        @change="setHandle('se')"
      >se</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.ne"
        @change="setHandle('ne')"
      >ne</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.sw"
        @change="setHandle('sw')"
      >sw</label>
      <label class="flex items-center gap-2 text-sm"><input
        type="checkbox"
        :checked="options.resizable!.handles.nw"
        @change="setHandle('nw')"
      >nw</label>
    </div>
  </div>

  <GridsterStage height="640px">
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="item in dashboard"
        :key="item.id"
        :item="item"
      >
        <div class="w-full h-full flex items-center justify-center text-sm text-slate-700">
          #{{ item.id }}
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
