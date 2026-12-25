<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { ExternalLink, Github, Search } from 'lucide-vue-next'
import { computed, nextTick, reactive, ref } from 'vue'

import GridsterStage from '@/components/gridster-stage.vue'
import SectionHeader from '@/components/section-header.vue'
/**
 * ApiView — angular sections/api. Static reference table for the public
 * lib surface with a single text filter that matches against name + type +
 * description across GridsterConfig, GridsterItemConfig, events, and api
 * methods (results surfaced together).
 */
import '@wry-smile/gridster/styles.css'

interface ApiRow {
  name: string
  type: string
  default: string
  description: string
}

const gridsterConfigRows: ApiRow[] = [
  {
    name: 'gridType',
    type: 'GridType',
    default: 'Fit',
    description:
      'fit / scrollVertical / scrollHorizontal / fixed / verticalFixed / horizontalFixed',
  },
  {
    name: 'compactType',
    type: 'CompactType',
    default: 'None',
    description: '13 variants: none / up / left / 4-way diagonals / compactGrid',
  },
  {
    name: 'displayGrid',
    type: 'DisplayGrid',
    default: 'OnDragAndResize',
    description: 'always / onDrag&Resize / none',
  },
  {
    name: 'pushItems',
    type: 'boolean',
    default: 'false',
    description: 'push colliding items while dragging/resizing',
  },
  {
    name: 'pushResizeItems',
    type: 'boolean',
    default: 'false',
    description: 'shrink adjacent items when resizing',
  },
  {
    name: 'pushDirections',
    type: '{north, east, south, west}',
    default: 'all true',
    description: 'which directions items may be pushed into',
  },
  {
    name: 'swap',
    type: 'boolean',
    default: 'true',
    description: 'allow items to switch position on drop',
  },
  {
    name: 'swapWhileDragging',
    type: 'boolean',
    default: 'false',
    description: 'swap live during the drag gesture',
  },
  {
    name: 'draggable',
    type: 'Draggable',
    default: '{ enabled: false, delayStart: 0, ... }',
    description: 'whole-grid drag settings',
  },
  {
    name: 'resizable',
    type: 'Resizable',
    default: '{ enabled: false, handles }',
    description: 'whole-grid resize settings',
  },
  { name: 'margin', type: 'number', default: '10', description: 'gap between items in px' },
  {
    name: 'outerMargin',
    type: 'boolean',
    default: 'true',
    description: 'apply margin at the grid container edges',
  },
  {
    name: 'minCols / maxCols',
    type: 'number',
    default: '1 / 100',
    description: 'column count bounds',
  },
  {
    name: 'minRows / maxRows',
    type: 'number',
    default: '1 / 100',
    description: 'row count bounds',
  },
  {
    name: 'fixedColWidth / fixedRowHeight',
    type: 'number',
    default: '250',
    description: 'pixel sizes for fixed / verticalFixed / horizontalFixed',
  },
  {
    name: 'useTransformPositioning',
    type: 'boolean',
    default: 'true',
    description: 'translate3d vs top/left',
  },
  {
    name: 'mobileBreakpoint',
    type: 'number',
    default: '640',
    description: 'px threshold at which the grid stacks',
  },
  {
    name: 'enableEmptyCellClick',
    type: 'boolean',
    default: 'false',
    description: 'enable click on empty cells',
  },
  {
    name: 'enableEmptyCellContextMenu / Drop / Drag',
    type: 'boolean',
    default: 'false',
    description: 'more empty-cell events',
  },
]

const itemRows: ApiRow[] = [
  { name: 'x / y', type: 'number', default: '0', description: 'grid cell position' },
  { name: 'cols / rows', type: 'number', default: '1', description: 'span on the grid' },
  {
    name: 'minItemCols / minItemRows',
    type: 'number',
    default: 'inherit',
    description: 'lower bounds for this item',
  },
  {
    name: 'maxItemCols / maxItemRows',
    type: 'number',
    default: 'inherit',
    description: 'upper bounds for this item',
  },
  {
    name: 'dragEnabled / resizeEnabled',
    type: 'boolean',
    default: 'inherit',
    description: 'per-item override',
  },
  {
    name: 'compactEnabled',
    type: 'boolean',
    default: 'true',
    description: 'include this item when compacting',
  },
  {
    name: 'itemAspectRatio',
    type: 'number',
    default: 'inherit',
    description: 'width / height ratio maintained on resize',
  },
  {
    name: 'resizableHandles',
    type: 'ResizableHandles',
    default: 'inherit',
    description: 'override per-edge handles',
  },
  {
    name: 'layerIndex',
    type: 'number',
    default: 'defaultLayerIndex',
    description: 'z-stack layer (multi-layer mode)',
  },
]

const events: { name: string; signature: string; desc: string }[] = [
  {
    name: 'item-init',
    signature: '(payload: { item, itemComponent })',
    desc: 'item mounted for the first time',
  },
  {
    name: 'item-change',
    signature: '(payload: { item, itemComponent })',
    desc: 'x / y / cols / rows mutated',
  },
  {
    name: 'item-resize',
    signature: '(payload: { item, itemComponent })',
    desc: 'pixel width / height changed',
  },
  {
    name: 'initCallback',
    signature: '(gridster, api)',
    desc: 'grid initialized before first layout',
  },
  { name: 'destroyCallback', signature: '(gridster)', desc: 'before teardown' },
  { name: 'gridSizeChangedCallback', signature: '(gridster)', desc: 'columns / rows changed' },
  { name: 'itemRemovedCallback', signature: '(item, itemComponent)', desc: 'item unmounted' },
  {
    name: 'itemInitCallback',
    signature: '(item, itemComponent)',
    desc: 'item first became visible',
  },
]

const apiMethods: { name: string; desc: string }[] = [
  { name: 'canPlace(item, change?)', desc: 'preview a placement without changing the layout' },
  { name: 'updateItem(item, change)', desc: 'apply a placement and report the items pushed' },
  { name: 'addItem(item)', desc: 'place a new item and reserve its cells until it mounts' },
  { name: 'getSelectedItems()', desc: 'read items in selection order' },
  { name: 'setSelectedItems(items)', desc: 'replace the selection' },
  { name: 'calculateLayout()', desc: 'recompute the grid positions' },
  { name: 'resize()', desc: 'trigger a resize recalculation' },
  { name: 'getNextPossiblePosition(item, from?)', desc: 'find next free cell for an item' },
  { name: 'getFirstPossiblePosition(item)', desc: 'same, scanning from (0, 0)' },
  { name: 'getLastPossiblePosition(item)', desc: 'same, scanning from the farthest existing item' },
  {
    name: 'getItemController(item)',
    desc: 'return a consumer item controller for update/remove/layer helpers',
  },
  { name: 'getItemComponent(item)', desc: 'return the GridsterItem instance for a config object' },
]

const query = ref('')
const apiStatus = ref('api ready')
const gridsterRef = ref<InstanceType<typeof Gridster> | null>(null)

const apiDashboard = ref<Array<GridsterItemConfig & { id: number; label: string }>>([
  { id: 1, label: 'API #1', x: 0, y: 0, cols: 2, rows: 1 },
  { id: 2, label: 'API #2', x: 2, y: 0, cols: 1, rows: 1 },
])

const apiOptions = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  minCols: 4,
  minRows: 3,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

const filteredGridsterConfig = computed(() =>
  filterRows(
    gridsterConfigRows as unknown as Array<Record<string, string | undefined>>,
    query.value,
  ),
)
const filteredItemConfig = computed(() =>
  filterRows(itemRows as unknown as Array<Record<string, string | undefined>>, query.value),
)
const filteredEvents = computed(() =>
  filterRows(events as unknown as Array<Record<string, string | undefined>>, query.value),
)
const filteredApi = computed(() =>
  filterRows(apiMethods as unknown as Array<Record<string, string | undefined>>, query.value),
)

const matchCount = computed(
  () =>
    filteredGridsterConfig.value.length +
    filteredItemConfig.value.length +
    filteredEvents.value.length +
    filteredApi.value.length,
)
const noMatches = computed(() => query.value.trim().length > 0 && matchCount.value === 0)

function filterRows(
  rows: Array<Record<string, string | undefined>>,
  q: string,
): Array<Record<string, string | undefined>> {
  const needle = q.trim().toLowerCase()
  if (!needle) return rows
  return rows.filter(
    (r) =>
      (r.name ?? '').toLowerCase().includes(needle) ||
      (r.description ?? '').toLowerCase().includes(needle) ||
      (r.type ?? '').toLowerCase().includes(needle) ||
      (r.signature ?? '').toLowerCase().includes(needle) ||
      (r.desc ?? '').toLowerCase().includes(needle),
  )
}

async function runResizeApi() {
  apiOptions.minCols = 6
  await nextTick()
  gridsterRef.value?.api.resize()
  gridsterRef.value?.api.calculateLayout()
  apiStatus.value = `resize columns ${gridsterRef.value?.$gridster.columns}`
}

function runPositionApi() {
  const first = gridsterRef.value?.api.getFirstPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
  const next = { x: 0, y: 0, cols: 1, rows: 1 }
  const foundNext = gridsterRef.value?.api.getNextPossiblePosition(next, { x: 1, y: 0 })
  const itemController = gridsterRef.value?.api.getItemController(apiDashboard.value[0])
  apiStatus.value = `first ${first?.x},${first?.y}; next ${foundNext ? `${next.x},${next.y}` : 'none'}; component ${itemController?.getItem().id}`
}
</script>

<template>
  <SectionHeader
    title="API reference"
    subtitle="All options, item fields, events, and api methods. Search filters across all four sections."
  />

  <div class="px-6 py-4 space-y-8">
    <section class="space-y-3">
      <h3 class="text-sm font-semibold text-slate-800 uppercase tracking-wider">API harness</h3>
      <div class="flex flex-wrap items-center gap-3">
        <button
          class="inline-flex items-center px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-700"
          @click="runResizeApi"
        >
          Run resize API
        </button>
        <button
          class="inline-flex items-center px-3 py-1.5 rounded bg-slate-900 text-white text-sm hover:bg-slate-800"
          @click="runPositionApi"
        >
          Run position API
        </button>
        <code class="text-xs text-slate-600">{{ apiStatus }}</code>
      </div>
      <GridsterStage height="260px">
        <Gridster ref="gridsterRef" v-model:items="apiDashboard" :options="apiOptions">
          <GridsterItem v-for="item in apiDashboard" :key="item.id" :item="item">
            <div class="w-full h-full flex items-center justify-center text-sm">
              {{ item.label }}
            </div>
          </GridsterItem>
        </Gridster>
      </GridsterStage>
    </section>

    <!-- Search bar -->
    <div class="sticky top-0 z-10 bg-slate-50/80 backdrop-blur-sm py-2">
      <div class="relative">
        <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          v-model="query"
          type="search"
          placeholder="Search name, type, description…"
          class="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
        />
      </div>
      <p class="mt-1.5 text-xs text-slate-500">
        <span v-if="query">{{ matchCount }} match{{ matchCount === 1 ? '' : 'es' }}</span>
        <span v-else
          >{{ gridsterConfigRows.length + itemRows.length + events.length + apiMethods.length }}
          entries</span
        >
      </p>
    </div>

    <!-- Empty state -->
    <div
      v-if="noMatches"
      class="px-3 py-6 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded"
    >
      No API entries match <code class="code-cell">{{ query }}</code>.
    </div>

    <!-- GridsterConfig -->
    <section v-if="filteredGridsterConfig.length">
      <h3 class="text-sm font-semibold text-slate-800 uppercase tracking-wider mb-2">
        GridsterConfig
      </h3>
      <table class="w-full text-sm">
        <thead class="text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
          <tr>
            <th class="text-left py-1">Name</th>
            <th class="text-left py-1">Type</th>
            <th class="text-left py-1">Default</th>
            <th class="text-left py-1">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filteredGridsterConfig" :key="r.name" class="border-b border-slate-100">
            <td class="py-1 pr-2 code-cell">
              {{ r.name }}
            </td>
            <td class="py-1 pr-2 text-slate-600">
              {{ r.type }}
            </td>
            <td class="py-1 pr-2 text-slate-600">
              {{ r.default }}
            </td>
            <td class="py-1 text-slate-700">
              {{ r.description }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="filteredItemConfig.length">
      <h3 class="text-sm font-semibold text-slate-800 uppercase tracking-wider mb-2">
        GridsterItemConfig
      </h3>
      <table class="w-full text-sm">
        <thead class="text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
          <tr>
            <th class="text-left py-1">Name</th>
            <th class="text-left py-1">Type</th>
            <th class="text-left py-1">Default</th>
            <th class="text-left py-1">Description</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filteredItemConfig" :key="r.name" class="border-b border-slate-100">
            <td class="py-1 pr-2 code-cell">
              {{ r.name }}
            </td>
            <td class="py-1 pr-2 text-slate-600">
              {{ r.type }}
            </td>
            <td class="py-1 pr-2 text-slate-600">
              {{ r.default }}
            </td>
            <td class="py-1 text-slate-700">
              {{ r.description }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="filteredEvents.length || filteredApi.length" class="grid md:grid-cols-2 gap-8">
      <div v-if="filteredEvents.length">
        <h3 class="text-sm font-semibold text-slate-800 uppercase tracking-wider mb-2">Events</h3>
        <ul class="space-y-2">
          <li v-for="e in filteredEvents" :key="e.name" class="text-sm">
            <span class="code-cell">{{ e.name }}</span>
            <span class="text-slate-500 ml-2">{{ e.signature }}</span>
            <div class="text-slate-700 mt-1">
              {{ e.desc }}
            </div>
          </li>
        </ul>
      </div>
      <div v-if="filteredApi.length">
        <h3 class="text-sm font-semibold text-slate-800 uppercase tracking-wider mb-2">
          api methods
        </h3>
        <ul class="space-y-2">
          <li v-for="m in filteredApi" :key="m.name" class="text-sm">
            <span class="code-cell">{{ m.name }}</span>
            <div class="text-slate-700 mt-1">
              {{ m.desc }}
            </div>
          </li>
        </ul>
      </div>
    </section>

    <section>
      <a
        href="https://github.com/tiberiuzuld/angular-gridster2/tree/master/src/app/sections/api"
        target="_blank"
        class="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:text-sky-800"
      >
        <Github :size="14" /> Angular api reference <ExternalLink :size="12" />
      </a>
    </section>
  </div>
</template>
