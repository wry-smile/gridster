<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '../src/lib'
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { DirTypes, DisplayGrid, Gridster, GridsterItem, GridType, useGridster } from '../src/lib'

interface ItemExtras extends GridsterItemConfig {
  id: number
}

const gridRef = ref<InstanceType<typeof Gridster>>()
onMounted(() => {
  Object.assign(window, {
    readGrid: () => {
      const grid = gridRef.value?.$gridster
      return grid && { dragInProgress: grid.dragInProgress, mobile: grid.mobile }
    },
  })
})

const scenario = ref(new URLSearchParams(window.location.search).get('scenario') ?? 'drag')
const dirType = ref<DirTypes>(DirTypes.RTL)

const dragItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 1, rows: 1, x: 3, y: 2 },
])

const rtlItems = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 2, x: 2, y: 0 },
  { id: 3, cols: 1, rows: 1, x: 4, y: 0 },
  { id: 4, cols: 1, rows: 1, x: 5, y: 2 },
])

const mobileItems = ref<ItemExtras[]>([
  { id: 1, cols: 2, rows: 1, x: 0, y: 0 },
  { id: 2, cols: 2, rows: 2, x: 2, y: 0 },
  { id: 3, cols: 1, rows: 1, x: 4, y: 0 },
])

const marginGrowItems = ref<ItemExtras[]>([
  { id: 1, cols: 1, rows: 1, x: 3, y: 0 },
  { id: 2, cols: 1, rows: 1, x: 0, y: 0 },
])

const publicApiItems = ref<ItemExtras[]>([{ id: 1, cols: 1, rows: 1, x: 0, y: 0 }])

const publicApiOptions: GridsterConfig = {
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  margin: 10,
  minCols: 4,
  maxCols: 4,
  minRows: 3,
  maxRows: 3,
  pushItems: true,
  draggable: { enabled: true },
  resizable: { enabled: true },
}

const PublicApiControls = defineComponent({
  setup() {
    const publicApi = useGridster()

    function addPublicApiItem() {
      publicApi.addItem({ id: 2, cols: 1, rows: 1, x: 1, y: 0 })
    }

    function growPublicApiItem() {
      const item = publicApi.getItem((currentItem) => currentItem.id === 1)
      if (!item) {
        return
      }
      publicApi.updateItem(item, { cols: 2, rows: 2 })
    }

    function removePublicApiItem() {
      publicApi.removeItem((currentItem) => currentItem.id === 2)
    }

    function hidePublicApiGrid() {
      publicApi.updateOptions({ displayGrid: DisplayGrid.None })
    }

    return () =>
      h('div', [
        h('button', { type: 'button', 'data-testid': 'api-add', onClick: addPublicApiItem }, 'Add'),
        h(
          'button',
          { type: 'button', 'data-testid': 'api-grow', onClick: growPublicApiItem },
          'Grow',
        ),
        h(
          'button',
          { type: 'button', 'data-testid': 'api-remove', onClick: removePublicApiItem },
          'Remove',
        ),
        h(
          'button',
          { type: 'button', 'data-testid': 'api-hide-grid', onClick: hidePublicApiGrid },
          'Hide grid',
        ),
      ])
  },
})

const currentItems = computed<ItemExtras[]>({
  get: () => {
    switch (scenario.value) {
      case 'rtl-ltr':
        return rtlItems.value
      case 'mobile':
        return mobileItems.value
      case 'margin-grow':
        return marginGrowItems.value
      case 'public-api':
        return publicApiItems.value
      default:
        return dragItems.value
    }
  },
  set: (items) => {
    switch (scenario.value) {
      case 'rtl-ltr':
        rtlItems.value = items
        break
      case 'mobile':
        mobileItems.value = items
        break
      case 'margin-grow':
        marginGrowItems.value = items
        break
      case 'public-api':
        publicApiItems.value = items
        break
      default:
        dragItems.value = items
    }
  },
})

const currentItemsJson = computed(() => JSON.stringify(currentItems.value))

const currentOptions = computed<GridsterConfig>(() => {
  switch (scenario.value) {
    case 'rtl-ltr':
      return {
        gridType: GridType.Fit,
        displayGrid: DisplayGrid.Always,
        dirType: dirType.value,
        margin: 10,
        minCols: 7,
        maxCols: 7,
        minRows: 5,
        maxRows: 5,
        pushItems: true,
        draggable: { enabled: true },
        resizable: { enabled: true },
      }
    case 'mobile':
      return {
        gridType: GridType.Fit,
        margin: 10,
        minCols: 7,
        maxCols: 7,
        minRows: 5,
        maxRows: 5,
        mobileBreakpoint: 640,
        draggable: { enabled: true },
        resizable: { enabled: true },
      }
    case 'resize':
      return {
        gridType: GridType.Fit,
        displayGrid: DisplayGrid.OnDragAndResize,
        margin: 10,
        minCols: 6,
        maxCols: 6,
        minRows: 4,
        maxRows: 4,
        pushItems: false,
        swap: false,
        draggable: { enabled: false },
        resizable: { enabled: true },
      }
    case 'margin-grow':
      return {
        gridType: GridType.Fit,
        displayGrid: DisplayGrid.Always,
        margin: 10,
        outerMargin: true,
        minCols: 4,
        maxCols: 12,
        minRows: 3,
        maxRows: 3,
        pushItems: false,
        swap: false,
        draggable: { enabled: true },
        resizable: { enabled: false },
      }
    case 'public-api':
      return publicApiOptions
    default:
      return {
        gridType: GridType.Fit,
        displayGrid: DisplayGrid.OnDragAndResize,
        margin: 10,
        minCols: 6,
        maxCols: 6,
        minRows: 4,
        maxRows: 4,
        pushItems: false,
        swap: false,
        draggable: { enabled: true },
        resizable: { enabled: false },
      }
  }
})

function setScenario(next: string) {
  scenario.value = next
}

function setDirection(next: DirTypes) {
  dirType.value = next
  scenario.value = 'rtl-ltr'
}

function updateCurrentItem(id: number, item: GridsterItemConfig) {
  const list = currentItems.value
  const index = list.findIndex((currentItem) => currentItem.id === id)
  if (index === -1) {
    return
  }
  list[index] = {
    ...item,
    id,
  }
}

function syncBodyDirection() {
  if (scenario.value === 'rtl-ltr' && dirType.value === DirTypes.RTL) {
    document.body.setAttribute('dir', 'rtl')
  } else {
    document.body.removeAttribute('dir')
  }
}

onMounted(syncBodyDirection)
watch(currentOptions, syncBodyDirection, { deep: true })
watch(scenario, syncBodyDirection)
watch(dirType, syncBodyDirection)

onBeforeUnmount(() => {
  document.body.removeAttribute('dir')
})

defineExpose({
  setScenario,
  setDirection,
})
</script>

<template>
  <div class="e2e-stage" :data-scenario="scenario" :data-items="currentItemsJson">
    <button type="button" data-testid="set-ltr" @click="setDirection(DirTypes.LTR)">LTR</button>
    <button type="button" data-testid="set-rtl" @click="setDirection(DirTypes.RTL)">RTL</button>
    <Gridster ref="gridRef" v-model:items="currentItems" :options="currentOptions">
      <PublicApiControls v-if="scenario === 'public-api'" />
      <GridsterItem
        v-for="(item, index) in currentItems"
        :key="`${scenario}-${item.id}`"
        v-model:item="currentItems[index]"
        :data-item-id="item.id"
        @update:item="updateCurrentItem(item.id, $event)"
      >
        <div class="e2e-item-label">#{{ item.id }}</div>
      </GridsterItem>
    </Gridster>
  </div>
</template>
