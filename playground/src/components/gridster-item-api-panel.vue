<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { useGridster, useGridsterItem } from '@wry-smile/gridster'
import { CopyPlus, Maximize2, SlidersHorizontal, Trash2 } from 'lucide-vue-next'
import { computed } from 'vue'

interface PanelItem extends GridsterItemConfig {
  id: number
  label?: string
}

const props = defineProps<{
  item: PanelItem
}>()

const emit = defineEmits<{
  action: [label: string]
}>()

const gridster = useGridster()
const itemController = useGridsterItem()

const itemLabel = computed(() => props.item.label ?? `Widget #${props.item.id}`)

function stopGridsterGesture(event: MouseEvent | TouchEvent) {
  event.preventDefault()
  event.stopPropagation()
}

function nextId() {
  return (
    gridster.getItems().reduce((maxId, item) => {
      const id = Number((item as PanelItem).id)
      return Number.isFinite(id) ? Math.max(maxId, id) : maxId
    }, 0) + 1
  )
}

function addSibling(event: MouseEvent | TouchEvent) {
  stopGridsterGesture(event)
  const id = nextId()
  gridster.addItem({
    id,
    x: props.item.x + props.item.cols,
    y: props.item.y,
    cols: 1,
    rows: 1,
    label: `Child API #${id}`,
  })
  emit('action', `child-add: #${id}`)
}

function growItem(event: MouseEvent | TouchEvent) {
  stopGridsterGesture(event)
  itemController.update((item) => ({
    ...item,
    cols: Math.min((item.cols ?? 1) + 1, 4),
    rows: Math.min((item.rows ?? 1) + 1, 3),
  }))
  emit('action', `child-grow: #${props.item.id}`)
}

function toggleMargin(event: MouseEvent | TouchEvent) {
  stopGridsterGesture(event)
  gridster.updateOptions((options: GridsterConfig) => ({
    margin: options.margin === 10 ? 18 : 10,
  }))
  emit('action', 'child-options: margin')
}

function removeSelf(event: MouseEvent | TouchEvent) {
  stopGridsterGesture(event)
  itemController.remove()
  emit('action', `child-remove: #${props.item.id}`)
}
</script>

<template>
  <div class="gridster-item-content w-full h-full p-3 flex flex-col gap-2 text-left">
    <div class="min-w-0">
      <p class="text-sm font-medium text-slate-800 truncate">
        {{ itemLabel }}
      </p>
      <p class="text-[11px] text-slate-500">useGridsterItem inside item content</p>
    </div>

    <div class="mt-auto grid grid-cols-2 gap-1.5">
      <button
        class="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
        title="add item from child component"
        @mousedown="addSibling"
        @touchstart="addSibling"
      >
        <CopyPlus :size="13" />
        Add
      </button>
      <button
        class="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
        title="update this item from child component"
        @mousedown="growItem"
        @touchstart="growItem"
      >
        <Maximize2 :size="13" />
        Grow
      </button>
      <button
        class="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
        title="update gridster options from child component"
        @mousedown="toggleMargin"
        @touchstart="toggleMargin"
      >
        <SlidersHorizontal :size="13" />
        Margin
      </button>
      <button
        class="inline-flex items-center justify-center gap-1 rounded border border-red-200 bg-white px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
        title="remove this item from child component"
        @mousedown="removeSelf"
        @touchstart="removeSelf"
      >
        <Trash2 :size="13" />
        Remove
      </button>
    </div>
  </div>
</template>
