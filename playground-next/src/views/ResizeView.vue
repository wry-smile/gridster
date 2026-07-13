<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github } from 'lucide-vue-next'
/**
 * ResizeView — angular sections/resize. Toggle resizable handles + itemAspectRatio.
 */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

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

const optionsForGridster = computed<GridsterConfig>(() => {
  void tick.value
  return {
    ...options,
    draggable: options.draggable ? { ...options.draggable } : undefined,
    resizable: options.resizable
      ? {
          ...options.resizable,
          handles: { ...options.resizable.handles },
        }
      : undefined,
  }
})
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
        v-model="options.resizable!.handles.s"
        type="checkbox"
        @change="changedOptions"
      >s</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.e"
        type="checkbox"
        @change="changedOptions"
      >e</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.n"
        type="checkbox"
        @change="changedOptions"
      >n</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.w"
        type="checkbox"
        @change="changedOptions"
      >w</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.se"
        type="checkbox"
        @change="changedOptions"
      >se</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.ne"
        type="checkbox"
        @change="changedOptions"
      >ne</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.sw"
        type="checkbox"
        @change="changedOptions"
      >sw</label>
      <label class="flex items-center gap-2 text-sm"><input
        v-model="options.resizable!.handles.nw"
        type="checkbox"
        @change="changedOptions"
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
