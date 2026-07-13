<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster-next'
import { Gridster, GridsterItem, GridType } from '@wry-smile/gridster-next'
/** ItemsView — per-item dragEnabled / resizeEnabled / minItemCols / minItemRows. */
import { computed, reactive, ref } from 'vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster-next/styles.css'

interface ItemExtras extends GridsterItemConfig {
  id: number
  label?: string
  hasContent?: boolean
}

const dashboard = ref<ItemExtras[]>([
  { cols: 2, rows: 2, y: 0, x: 0, id: 1, minItemRows: 2, minItemCols: 2, label: 'Min 2x2' },
  { cols: 2, rows: 2, y: 0, x: 2, id: 2, maxItemRows: 2, maxItemCols: 2, label: 'Max 2x2' },
  { cols: 2, rows: 1, y: 0, x: 4, id: 3, dragEnabled: true, resizeEnabled: true, label: 'Drag+Resize on' },
  { cols: 2, rows: 1, y: 1, x: 4, id: 4, dragEnabled: false, resizeEnabled: false, label: 'Drag+Resize off' },
  { cols: 2, rows: 1, y: 2, x: 0, id: 5, compactEnabled: false, label: 'compactEnabled=false' },
  { cols: 2, rows: 1, y: 2, x: 2, id: 6, hasContent: true },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

const optionsForGridster = computed(() => options)
</script>

<template>
  <SectionHeader title="Items" subtitle="Per-item dragEnabled / resizeEnabled / minItemCols/Rows / maxItemCols/Rows / compactEnabled." />

  <GridsterStage>
    <Gridster :options="optionsForGridster">
      <GridsterItem
        v-for="item in dashboard"
        :key="item.id"
        :item="item"
      >
        <template v-if="item.hasContent">
          <div class="gridster-item-content w-full h-full flex items-center justify-center text-sm">
            Clickable content
          </div>
        </template>
        <template v-else>
          <div class="w-full h-full flex items-center justify-center text-sm text-slate-700">
            {{ item.label }}
          </div>
        </template>
      </GridsterItem>
    </Gridster>
  </GridsterStage>
</template>
