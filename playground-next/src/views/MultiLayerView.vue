<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-vue-next'
/**
 * MultiLayerView — angular sections/multiLayer. Stack 3 widgets at the same
 * (x,y) on different layers. Uses `<GridsterItem ref="...">` to access the
 * bringToFront / sendToBack imperative API directly through the Vue SFC —
 * no need to import `GridsterItemCore` from the lib, no need to dig the
 * component out of `gridster.api.getItemComponent()`.
 */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface LayeredItem extends GridsterItemConfig {
  id: number
  label?: string
  layerIndex?: number
}

const dashboard = ref<LayeredItem[]>([
  { id: 1, cols: 2, rows: 2, x: 0, y: 0, layerIndex: 1, label: 'Layer 1 (red bg)' },
  { id: 2, cols: 2, rows: 2, x: 1, y: 1, layerIndex: 2, label: 'Layer 2 (green bg)' },
  { id: 3, cols: 2, rows: 2, x: 2, y: 2, layerIndex: 3, label: 'Layer 3 (blue bg)' },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  pushItems: false,
  swap: true,
  allowMultiLayer: true,
  defaultLayerIndex: 1,
  maxLayerIndex: 3,
  baseLayerIndex: 2,
  swapWhileDragging: false,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

/**
 * `itemRefs` tracks one ref per dashboard item, in the same order as `dashboard`.
 * Vue `ref` arrays are awkward to keep in sync, so we use a Map keyed by id.
 */
const itemRefs = new Map<number, InstanceType<typeof GridsterItem> | null>()

const tick = ref(0)
const optionsForGridster = computed(() => {
  tick.value
  return {
    ...options,
    draggable: { ...options.draggable },
    resizable: { ...options.resizable },
  }
})
const layerColors = ['bg-red-200', 'bg-emerald-200', 'bg-sky-200']

function changedOptions() {
  tick.value++
}

function addItem() {
  const nextId = (dashboard.value.at(-1)?.id ?? 0) + 1
  dashboard.value.push({ id: nextId, x: 0, y: 0, cols: 2, rows: 1, label: `Layer ${options.defaultLayerIndex} (new)` })
}

function removeItem(event: MouseEvent | TouchEvent, item: LayeredItem) {
  event.preventDefault()
  event.stopPropagation()
  dashboard.value.splice(dashboard.value.indexOf(item), 1)
}
</script>

<template>
  <SectionHeader title="Multi Layer" subtitle="Stack 3 widgets at the same (x,y) on different layers. Use the buttons to send front/back." />

  <div class="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 items-center">
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.allowMultiLayer"
      type="checkbox"
      @change="changedOptions"
    > Allow Multi Layer</label>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.swap"
      type="checkbox"
      @change="changedOptions"
    > Swap Items</label>
    <label class="flex items-center gap-2 text-sm text-slate-700"><input
      v-model="options.swapWhileDragging"
      type="checkbox"
      @change="changedOptions"
    > Swap Items While Dragging</label>
    <button
      class="inline-flex h-8 w-8 items-center justify-center rounded bg-slate-900 text-white hover:bg-slate-800"
      aria-label="Add item"
      @click="addItem"
    >
      <Plus :size="16" />
    </button>
  </div>

  <GridsterStage height="520px">
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="(item, i) in dashboard"
        :key="item.id"
        :ref="(el) => { itemRefs.set(item.id, el as InstanceType<typeof GridsterItem> | null) }"
        :item="item"
      >
        <div class="w-full h-full flex flex-col items-center justify-center p-3 gap-2 rounded relative" :class="[layerColors[i % layerColors.length]]">
          <span class="text-sm text-slate-800">{{ item.label }}</span>
          <span class="text-xs text-slate-700">LayerIndex: {{ item.layerIndex === undefined ? options.defaultLayerIndex : item.layerIndex }}</span>
          <div class="flex gap-1">
            <button
              class="px-2 py-1 bg-white rounded text-xs hover:bg-slate-50"
              :data-testid="`bring-item-${item.id}-front`"
              @mousedown.stop.prevent="itemRefs.get(item.id)?.bringToFront(1)"
            >
              <ArrowUp :size="12" class="inline" /> Front
            </button>
            <button
              class="px-2 py-1 bg-white rounded text-xs hover:bg-slate-50"
              :data-testid="`send-item-${item.id}-back`"
              @mousedown.stop.prevent="itemRefs.get(item.id)?.sendToBack(1)"
            >
              <ArrowDown :size="12" class="inline" /> Back
            </button>
          </div>
          <button
            class="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded bg-white/80 text-slate-700 hover:bg-white"
            aria-label="remove"
            @mousedown.stop="removeItem($event, item)"
            @touchstart.stop="removeItem($event, item)"
          >
            <Trash2 :size="13" />
          </button>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
