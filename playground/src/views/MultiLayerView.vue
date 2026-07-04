<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ArrowDown, ArrowUp } from 'lucide-vue-next'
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
import '@wry-smile/gridster/styles.css'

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
  allowMultiLayer: true,
  defaultLayerIndex: 0,
  maxLayerIndex: 3,
  baseLayerIndex: 1,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

/**
 * `itemRefs` tracks one ref per dashboard item, in the same order as `dashboard`.
 * Vue `ref` arrays are awkward to keep in sync, so we use a Map keyed by id.
 */
const itemRefs = new Map<number, InstanceType<typeof GridsterItem> | null>()

const optionsForGridster = computed(() => options)
const layerColors = ['bg-red-200', 'bg-emerald-200', 'bg-sky-200']
</script>

<template>
  <SectionHeader title="Multi Layer" subtitle="Stack 3 widgets at the same (x,y) on different layers. Use the buttons to send front/back." />

  <GridsterStage height="520px">
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="(item, i) in dashboard"
        :key="item.id"
        :ref="(el) => { itemRefs.set(item.id, el as InstanceType<typeof GridsterItem> | null) }"
        :item="item"
      >
        <div class="w-full h-full flex flex-col items-center justify-center p-3 gap-2 rounded" :class="[layerColors[i % layerColors.length]]">
          <span class="text-sm text-slate-800">{{ item.label }}</span>
          <div class="flex gap-1">
            <button
              class="px-2 py-1 bg-white rounded text-xs hover:bg-slate-50"
              @mousedown="$event.preventDefault(); itemRefs.get(item.id)?.bringToFront(1)"
            >
              <ArrowUp :size="12" class="inline" /> Front
            </button>
            <button
              class="px-2 py-1 bg-white rounded text-xs hover:bg-slate-50"
              @mousedown="$event.preventDefault(); itemRefs.get(item.id)?.sendToBack(1)"
            >
              <ArrowDown :size="12" class="inline" /> Back
            </button>
          </div>
        </div>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
