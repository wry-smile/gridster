<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ExternalLink, Github } from 'lucide-vue-next'
/** GridEventsView — 9 lifecycle callbacks in a single dashboard. */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig { id: number }

const dashboard = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 1, x: 2, y: 0 },
  { id: 3, cols: 2, rows: 1, x: 0, y: 1 },
])

const log = ref<string[]>([])
function record(s: string) {
  const stamp = new Date().toLocaleTimeString()
  log.value.unshift(`[${stamp}] ${s}`)
  if (log.value.length > 12)
    log.value.length = 12
}

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  initCallback(_g: unknown, _a: unknown) { record('initCallback') },
  destroyCallback(_g: unknown) { record('destroyCallback') },
  gridSizeChangedCallback(_g: unknown) { record('gridSizeChangedCallback') },
  itemChangeCallback(item: GridsterItemConfig, _comp: unknown) { record(`itemChangeCallback id=${(item as any).id}`) },
  itemResizeCallback(item: GridsterItemConfig, _comp: unknown) { record(`itemResizeCallback id=${(item as any).id}`) },
  itemInitCallback(item: GridsterItemConfig, _comp: unknown) { record(`itemInitCallback id=${(item as any).id}`) },
  itemRemovedCallback(item: GridsterItemConfig, _comp: unknown) { record(`itemRemovedCallback id=${(item as any).id}`) },
  draggable: { enabled: true },
  resizable: { enabled: true },
})

const optionsForGridster = computed(() => options)
function clearLog() {
  log.value = []
}
</script>

<template>
  <SectionHeader title="Grid Events" subtitle="9 lifecycle callbacks: init / destroy / size / itemInit/Change/Resize/Removed / emptyCell*." />

  <div class="px-6 pt-4 flex items-center justify-between">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/gridEvents"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
    <button class="text-xs text-slate-500 underline" @click="clearLog">
      clear log
    </button>
  </div>

  <div class="px-6 py-4">
    <div class="border border-slate-200 rounded-md bg-white p-3 max-h-44 overflow-auto">
      <div v-if="log.length === 0" class="text-xs text-slate-400">
        Interact with the grid below to see callbacks fire.
      </div>
      <ol class="space-y-1 text-xs font-mono text-slate-700">
        <li v-for="(l, i) in log" :key="i">
          {{ l }}
        </li>
      </ol>
    </div>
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
