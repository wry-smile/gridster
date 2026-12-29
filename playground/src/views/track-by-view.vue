<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ArrowDown, ArrowUp, ExternalLink, Github } from 'lucide-vue-next'
/**
 * TrackByView — reorders the dashboard, GridsterItem stabilises via `:key`
 * binding (vue equivalent of angular `trackBy`).
 */
import { ref, shallowRef, triggerRef } from 'vue'
import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
import '@wry-smile/gridster/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
  label?: string
  hasContent?: boolean
}

const dashboard = ref<ItemExtras[]>([
  { id: 11, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 22, cols: 2, rows: 2, x: 2, y: 0 },
  { id: 33, cols: 1, rows: 1, x: 0, y: 1 },
  { id: 44, cols: 1, rows: 1, x: 1, y: 1 },
])

const options: GridsterConfig = {
  gridType: GridType.Fit,
  draggable: { enabled: true },
  resizable: { enabled: true },
}

function swap(idxA: number, idxB: number) {
  const [a, b] = [dashboard.value[idxA], dashboard.value[idxB]]
  if (!a || !b) return
  const t = dashboard.value[idxA]
  dashboard.value[idxA] = dashboard.value[idxB]
  dashboard.value[idxB] = t
}
function moveUp(i: number) {
  if (i > 0) swap(i, i - 1)
}
function moveDown(i: number) {
  if (i < dashboard.value.length - 1) swap(i + 1, i)
}

function importReactive<T>(initial: T) {
  const s = shallowRef(initial)
  triggerRef(s) // re-trigger consumers — they treat this as immutable rebuild
  return s
}

// Tiny demo: mutate server-side then replace whole array
function reload() {
  const next = dashboard.value.slice().reverse()
  dashboard.value = next
}

const _trigger = importReactive
</script>

<template>
  <SectionHeader
    title="Track By"
    subtitle="Use stable Vue :key on <GridsterItem>; the array order can change without losing drag/resize state."
  />

  <div class="px-6 pt-4 flex items-center gap-3">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/trackBy"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
    <button
      class="px-3 py-1.5 rounded bg-amber-600 text-white text-sm hover:bg-amber-700"
      @click="reload"
    >
      Reverse array (test track-by)
    </button>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem v-for="(item, i) in dashboard" :key="item.id" :item="item">
        <div class="w-full h-full flex items-center justify-center gap-2">
          <span class="text-sm text-slate-700">id={{ item.id }}</span>
          <button
            class="p-1 hover:bg-slate-100 rounded"
            @mousedown="
              $event.preventDefault();
              moveUp(i)
            "
          >
            <ArrowUp :size="12" />
          </button>
          <button
            class="p-1 hover:bg-slate-100 rounded"
            @mousedown="
              $event.preventDefault();
              moveDown(i)
            "
          >
            <ArrowDown :size="12" />
          </button>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
