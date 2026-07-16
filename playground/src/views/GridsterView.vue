<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { DisplayGrid, Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster'
import { Plus, RotateCcw } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import GridsterItemApiPanel from '@/components/GridsterItemApiPanel.vue'
import GridsterItemHolder from '@/components/GridsterItemHolder.vue'
import GridsterStage from '@/components/GridsterStage.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import '@wry-smile/gridster/styles.css'

interface NextItem extends GridsterItemConfig {
  id: number
  label?: string
  hasContent?: boolean
}

const initialDashboard: NextItem[] = [
  { id: 1, x: 0, y: 0, cols: 2, rows: 1, label: 'Drag me' },
  { id: 2, x: 2, y: 0, cols: 2, rows: 2, label: 'Resize me' },
  { id: 3, x: 4, y: 0, cols: 1, rows: 1, label: 'Push target' },
  { id: 4, x: 0, y: 1, cols: 2, rows: 1, label: 'Child API panel', hasContent: true },
  { id: 5, x: 1, y: 1, cols: 1, rows: 1, dragEnabled: false, resizeEnabled: false, label: 'Locked' },
]

const dashboard = ref<NextItem[]>(structuredClone(initialDashboard))
const events = reactive({
  init: 0,
  change: 0,
  resize: 0,
  removed: 0,
  empty: 0,
})
const componentEvents = reactive({
  init: 0,
  change: 0,
  resize: 0,
  removed: 0,
  dragStart: 0,
  dragStop: 0,
  resizeStart: 0,
  resizeStop: 0,
  emptyClick: 0,
  modelUpdate: 0,
})
const lastEvent = ref('ready')

const options: GridsterConfig = {
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  minCols: 6,
  minRows: 4,
  pushItems: true,
  pushResizeItems: true,
  swap: true,
  allowMultiLayer: false,
  draggable: {
    enabled: true,
    ignoreContentClass: 'gridster-item-content',
    dragHandleClass: 'drag-handler',
  },
  resizable: {
    enabled: true,
  },
  enableEmptyCellClick: true,
  emptyCellClickCallback(_event, item) {
    events.empty++
    const id = (dashboard.value.at(-1)?.id ?? 0) + 1
    addGridsterItem({ ...item, id, label: `Empty cell #${id}` })
    lastEvent.value = `empty-cell: ${item.x},${item.y}`
  },
  itemInitCallback(item) {
    events.init++
    lastEvent.value = `init: #${(item as NextItem).id}`
  },
  itemChangeCallback(item) {
    events.change++
    lastEvent.value = `change: #${(item as NextItem).id} (${item.x},${item.y})`
  },
  itemResizeCallback(item) {
    events.resize++
    lastEvent.value = `resize: #${(item as NextItem).id} ${item.cols}x${item.rows}`
  },
  itemRemovedCallback(item) {
    events.removed++
    lastEvent.value = `removed: #${(item as NextItem).id}`
  },
}

const dashboardSnapshot = computed(() => {
  return dashboard.value.map(item => ({
    id: item.id,
    x: item.x,
    y: item.y,
    cols: item.cols,
    rows: item.rows,
  }))
})
const gridster = useGridster(options)

const {
  options: gridsterOptions,
  updateOptions,
  onInit,
  onItemChange,
  onItemResize,
  onItemRemoved,
  onDragStart,
  onDragStop,
  onResizeStart,
  onResizeStop,
  onEmptyCellClick,
  addItem: addGridsterItem,
  removeItem: removeGridsterItem,
  updateItem,
  setItems,
} = gridster

const dragEnabled = computed({
  get: () => gridsterOptions.value.draggable?.enabled ?? false,
  set: enabled => updateGridsterOptions({
    draggable: {
      ...gridsterOptions.value.draggable,
      enabled,
    },
  }),
})

const resizeEnabled = computed({
  get: () => gridsterOptions.value.resizable?.enabled ?? false,
  set: enabled => updateGridsterOptions({
    resizable: {
      ...gridsterOptions.value.resizable,
      enabled,
    },
  }),
})

const pushEnabled = computed({
  get: () => gridsterOptions.value.pushItems ?? false,
  set: pushItems => updateGridsterOptions({ pushItems }),
})

const swapEnabled = computed({
  get: () => gridsterOptions.value.swap ?? false,
  set: swap => updateGridsterOptions({ swap }),
})

function updateGridsterOptions(patch: GridsterConfig) {
  Object.assign(options, patch)
  updateOptions(options)
}

function itemId(item: GridsterItemConfig) {
  return (item as NextItem).id ?? '?'
}

function recordGridsterEvent(name: keyof typeof componentEvents, label: string, item?: GridsterItemConfig) {
  componentEvents[name]++
  lastEvent.value = item ? `${label}: #${itemId(item)}` : label
}

function recordItemModelUpdate(item: GridsterItemConfig) {
  componentEvents.modelUpdate++
  lastEvent.value = `update:item: #${itemId(item)} (${item.x},${item.y})`
}

function recordChildApiAction(label: string) {
  lastEvent.value = label
}

onInit(() => recordGridsterEvent('init', 'hook:onInit'))
onItemChange(({ item }) => recordGridsterEvent('change', 'hook:onItemChange', item))
onItemResize(({ item }) => recordGridsterEvent('resize', 'hook:onItemResize', item))
onItemRemoved(({ item }) => recordGridsterEvent('removed', 'hook:onItemRemoved', item))
onDragStart(({ item }) => recordGridsterEvent('dragStart', 'hook:onDragStart', item))
onDragStop(({ item }) => recordGridsterEvent('dragStop', 'hook:onDragStop', item))
onResizeStart(({ item }) => recordGridsterEvent('resizeStart', 'hook:onResizeStart', item))
onResizeStop(({ item }) => recordGridsterEvent('resizeStop', 'hook:onResizeStop', item))
onEmptyCellClick(({ item }) => recordGridsterEvent('emptyClick', 'hook:onEmptyCellClick', item))

function addItem() {
  const id = (dashboard.value.at(-1)?.id ?? 0) + 1
  addGridsterItem({ id, x: -1, y: -1, cols: 1, rows: 1, label: `Auto #${id}` })
}

function removeItem(event: MouseEvent | TouchEvent, item: NextItem) {
  event.preventDefault()
  event.stopPropagation()
  removeGridsterItem(item)
}

function reset() {
  setItems(structuredClone(initialDashboard))
  updateGridsterOptions({ disableAutoPositionOnConflict: false })
  events.init = 0
  events.change = 0
  events.resize = 0
  events.removed = 0
  events.empty = 0
  lastEvent.value = 'reset'
}

function moveFirstItem() {
  const item = dashboard.value[0]
  if (!item)
    return
  updateItem(item, {
    x: 3,
    y: 2,
    cols: 2,
    rows: 1,
  })
  lastEvent.value = `external-move: #${item.id}`
}

function replaceDashboard() {
  setItems([
    { id: 101, x: 0, y: 0, cols: 1, rows: 1, label: 'Replacement #101' },
    { id: 102, x: 1, y: 0, cols: 2, rows: 1, label: 'Replacement #102' },
  ])
  lastEvent.value = 'replace-dashboard'
}

function insertConflictItem() {
  updateGridsterOptions({ disableAutoPositionOnConflict: true })
  addGridsterItem({ id: 201, x: 0, y: 0, cols: 2, rows: 1, label: 'Conflict #201' })
  lastEvent.value = 'conflict-insert'
}

function removeFirstItem(event?: MouseEvent | TouchEvent) {
  event?.preventDefault()
  event?.stopPropagation()
  const first = dashboard.value[0]
  if (!first)
    return
  removeGridsterItem(first)
  lastEvent.value = `external-remove: #${first.id}`
}
</script>

<template>
  <SectionHeader
    title="Gridster"
    subtitle="New Vue 3 port sandbox: drag, resize, push, swap, empty-cell click, and lifecycle callbacks."
  />

  <div class="px-6 py-4 flex flex-wrap items-center gap-3 border-b border-slate-200">
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-700"
      @click="addItem"
    >
      <Plus :size="14" /> Add
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @click="reset"
    >
      <RotateCcw :size="14" /> Reset
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @click="moveFirstItem"
    >
      Move first
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @click="replaceDashboard"
    >
      Replace dashboard
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @click="insertConflictItem"
    >
      Insert conflict
    </button>
    <button
      class="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm hover:bg-slate-50"
      @mousedown.stop="removeFirstItem"
      @touchstart.stop="removeFirstItem"
    >
      Remove first
    </button>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input v-model="dragEnabled" type="checkbox" class="rounded">
      Drag
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input v-model="resizeEnabled" type="checkbox" class="rounded">
      Resize
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input v-model="pushEnabled" type="checkbox" class="rounded">
      Push
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input v-model="swapEnabled" type="checkbox" class="rounded">
      Swap
    </label>
    <span class="ml-auto text-xs font-mono text-slate-500">{{ lastEvent }}</span>
  </div>

  <div class="px-6 pt-4 grid grid-cols-5 gap-2 text-xs text-slate-600">
    <div class="rounded border border-slate-200 px-2 py-1">
      init {{ events.init }}
    </div>
    <div class="rounded border border-slate-200 px-2 py-1">
      change {{ events.change }}
    </div>
    <div class="rounded border border-slate-200 px-2 py-1">
      resize {{ events.resize }}
    </div>
    <div class="rounded border border-slate-200 px-2 py-1">
      removed {{ events.removed }}
    </div>
    <div class="rounded border border-slate-200 px-2 py-1">
      empty {{ events.empty }}
    </div>
  </div>

  <div class="grid grid-cols-[minmax(0,1fr)_280px] gap-4 px-6 py-4">
    <GridsterStage height="560px" :padded="false">
      <Gridster v-model:items="dashboard">
        <GridsterItem
          v-for="(item, index) in dashboard"
          :key="item.id"
          v-model:item="dashboard[index]"
          @update:item="recordItemModelUpdate"
        >
          <GridsterItemApiPanel
            v-if="item.hasContent"
            :item="item"
            @action="recordChildApiAction"
          />
          <GridsterItemHolder
            v-else
            :item="item"
            show-drag-handle
            @remove="removeItem"
          />
        </GridsterItem>
      </Gridster>
    </GridsterStage>

    <aside class="border border-slate-200 rounded-md bg-white overflow-hidden">
      <div class="px-3 py-2 border-b border-slate-200 text-sm font-medium text-slate-700">
        useGridster hooks
      </div>
      <div class="p-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
        <div class="rounded border border-slate-200 px-2 py-1">
          emit init {{ componentEvents.init }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          update:item {{ componentEvents.modelUpdate }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          change {{ componentEvents.change }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          resize {{ componentEvents.resize }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          drag start {{ componentEvents.dragStart }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          drag stop {{ componentEvents.dragStop }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          resize start {{ componentEvents.resizeStart }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          resize stop {{ componentEvents.resizeStop }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          removed {{ componentEvents.removed }}
        </div>
        <div class="rounded border border-slate-200 px-2 py-1">
          empty click {{ componentEvents.emptyClick }}
        </div>
      </div>
      <pre class="m-3 p-3 rounded bg-slate-950 text-slate-100 text-xs overflow-auto max-h-[330px]">{{ dashboardSnapshot }}</pre>
    </aside>
  </div>
</template>
