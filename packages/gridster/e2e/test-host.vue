<script setup lang="ts">
/**
 * E2E test host — picks a <Gridster> scenario based on `?scenario=` query.
 *
 * The host is intentionally kept outside packages/gridster/src/lib so it
 * ships as test-only and is not part of the published npm bundle (see
 * packages/gridster/package.json `files` field — only `dist` is published).
 *
 * Each scenario exports a fresh, isolated <Gridster> tree so cross-scenario
 * state cannot leak between tests in the same page.
 */
import { computed, h, ref } from 'vue'
import { Gridster, GridsterItem, GridType } from '../src/lib'

const scenario = ref<string>(new URLSearchParams(window.location.search).get('scenario') ?? 'swap')

interface ItemExtras { id: number, cols: number, rows: number, x: number, y: number }

/** Stable per-scenario items — playwright reads these by id. */
const swapItems = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 1, x: 2, y: 0 },
])

const pushItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 1, rows: 1, x: 0, y: 1 },
])

const boundaryItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 2, y: 1 },
])

const pipelineItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 0, y: 0 },
])

const raceItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 0, y: 0 },
])

const currentItems = computed<ItemExtras[]>(() => {
  switch (scenario.value) {
    case 'swap': return swapItems.value
    case 'push': return pushItems.value
    case 'boundary': return boundaryItems.value
    case 'pipeline': return pipelineItems.value
    case 'race': return raceItems.value
    default: return swapItems.value
  }
})

/**
 * Options per scenario. `swap: true / pushItems: true / enableBoundaryControl`
 * etc. live here so tests don't have to toggle UI controls.
 */
const currentOptions = computed(() => {
  switch (scenario.value) {
    case 'swap':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        swap: true,
        pushItems: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
    case 'push':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        pushItems: true,
        swap: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
    case 'boundary':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        enableBoundaryControl: true,
        swap: false,
        pushItems: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
    case 'pipeline':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        swap: false,
        pushItems: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
    case 'race':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        swap: false,
        pushItems: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
    default:
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 6, maxCols: 6, minRows: 4, maxRows: 4,
        swap: true,
        pushItems: false,
        compactType: 'none' as const,
        displayGrid: 'onDrag&Resize' as const,
        draggable: { enabled: true, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler' },
        resizable: { enabled: false },
      }
  }
})

/**
 * Pipeline / race specs need to assert against the live Gridster
 * instance. The simplest cross-build bridge is the symbol that
 * `<Gridster>` registers with `provide(GridsterKey, gs)` — the
 * `__vueParentComponent.provides` map of any descendant <GridsterItem>
 * holds the instance under `Symbol(Gridster)`. See e2e/pipeline.spec.ts
 * for the exact `page.evaluate` extraction.
 *
 * No setup-time wiring is needed here.
 */
</script>

<template>
  <div class="e2e-stage" data-scenario="swap">
    <Gridster
      :options="currentOptions"
    >
      <GridsterItem
        v-for="item in currentItems"
        :key="item.id"
        :item="item"
        :data-item-id="item.id"
      >
        <div class="e2e-item-label">
          #{{ item.id }}
        </div>
      </GridsterItem>
    </Gridster>
  </div>
</template>