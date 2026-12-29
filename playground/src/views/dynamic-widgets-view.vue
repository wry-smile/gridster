<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster'
import { ExternalLink, Github, Plus } from 'lucide-vue-next'
/**
 * DynamicWidgetsView — add/remove items dynamically, with three "widget types"
 * (red/blue/green) mirroring angular sections/dynamicWidgets.
 */
import { computed, nextTick, reactive, ref } from 'vue'
import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
import '@wry-smile/gridster/styles.css'

type WidgetKind = 'A' | 'B' | 'C'

interface ItemExtras extends GridsterItemConfig {
  id: number
  label?: string
  kind?: WidgetKind
}

let counter = 0
function nextId() {
  return ++counter
}

const kinds: Record<WidgetKind, string> = {
  A: 'Widget A — solid red',
  B: 'Widget B — solid blue',
  C: 'Widget C — solid green',
}

const kindColor: Record<WidgetKind, string> = {
  A: 'bg-red-500',
  B: 'bg-blue-500',
  C: 'bg-green-500',
}

const widgets = reactive<Record<WidgetKind, ItemExtras[]>>({
  A: [{ id: nextId(), cols: 2, rows: 2, x: 0, y: 0, kind: 'A' }],
  B: [{ id: nextId(), cols: 2, rows: 2, x: 0, y: 0, kind: 'B' }],
  C: [{ id: nextId(), cols: 2, rows: 2, x: 0, y: 0, kind: 'C' }],
})

const activeKind = ref<WidgetKind>('A')
const { addItem: addGridsterItem, removeItem: removeGridsterItem } = useGridster()
const dashboard = computed<ItemExtras[]>({
  get: () => widgets[activeKind.value],
  set: (items) => {
    widgets[activeKind.value] = items
  },
})

function selectKind(k: WidgetKind) {
  activeKind.value = k
}

function addWidget() {
  const cur = widgets[activeKind.value]
  const lastY = cur.reduce((max, w) => Math.max(max, w.y + w.rows), 0)
  addGridsterItem({ id: nextId(), cols: 2, rows: 2, x: 0, y: lastY, kind: activeKind.value })
}

async function removeWidget(item: ItemExtras) {
  removeGridsterItem(item)
  // force animation
  await nextTick()
}

const options: GridsterConfig = {
  gridType: GridType.Fit,
  pushItems: true,
  draggable: { enabled: true },
  resizable: { enabled: true },
}
</script>

<template>
  <SectionHeader
    title="Dynamic Widgets"
    subtitle="Three distinct widget sets, switch and add dynamically."
  />

  <div class="px-6 pt-4 flex items-center gap-2">
    <a
      href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/dynamicWidgets"
      target="_blank"
      class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
    >
      <Github :size="14" /> Source <ExternalLink :size="12" />
    </a>
  </div>

  <div class="px-6 py-4 flex items-center gap-3">
    <button
      v-for="k in ['A', 'B', 'C'] as const"
      :key="k"
      class="px-3 py-1.5 rounded text-sm border"
      :class="
        activeKind === k
          ? 'bg-sky-600 text-white border-sky-700'
          : 'bg-white text-slate-700 border-slate-300'
      "
      @click="selectKind(k)"
    >
      {{ kinds[k] }}
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-600 text-white text-sm hover:bg-emerald-700"
      @click="addWidget"
    >
      <Plus :size="14" /> Add widget
    </button>
  </div>

  <GridsterStage>
    <Gridster v-model:items="dashboard" :options="options">
      <GridsterItem v-for="item in dashboard" :key="item.id" :item="item">
        <div
          class="w-full h-full flex items-center justify-center text-white font-semibold"
          :class="[kindColor[item.kind!]]"
        >
          {{ kinds[item.kind!] }}
          <button
            class="ml-2 px-2 py-0.5 bg-white/30 hover:bg-white/50 rounded text-xs"
            @mousedown="
              $event.preventDefault();
              removeWidget(item)
            "
            @touchstart="
              $event.preventDefault();
              removeWidget(item)
            "
          >
            ×
          </button>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
