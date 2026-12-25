<script setup lang="ts">
import type { Gridster } from '../core/gridster'
import type { GridsterItemConfig } from '../core/gridster-item-config'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  patchProp,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { GridsterItem } from '../core/gridster-item'
import { GridsterUtils } from '../core/gridster-utils'
import { createScopedListener, useItemBindings } from './render-state'
import { itemKey, useContext } from './context'

const props = defineProps<{ item: GridsterItemConfig; tabindex?: number | string }>()
const emit = defineEmits<{ 'update:item': [item: GridsterItemConfig] }>()
const root = useTemplateRef<HTMLElement>('root')
const listen = createScopedListener()
const context = useContext()
const component = shallowRef<GridsterItem>()
const { classes, readStyle } = useItemBindings(component)
const tabIndex = computed(
  () => props.tabindex ?? (component.value?.keyboard?.focusable() ? 0 : undefined),
)
// A caller may focus the item in the same turn as calculateLayout().
watch(
  tabIndex,
  (value, previous) => {
    if (root.value) patchProp(root.value, 'tabindex', previous, value)
  },
  { flush: 'sync' },
)
const controller = context.controller(
  () => {
    if (!component.value)
      throw new Error('GridsterItem must be mounted before using layout actions')
    return component.value
  },
  () => props.item,
)
provide(itemKey, controller)
const { bringToFront, sendToBack } = controller
const directions = ['s', 'e', 'n', 'w', 'se', 'ne', 'sw', 'nw'] as const
const handles = computed(() => {
  const resize = component.value?.resize
  return resize?.resizeEnabled() ? directions.filter((key) => resize.resizableHandles()[key]) : []
})

function mount(grid: Gridster) {
  const item = new GridsterItem(root.value!, grid, props.item, listen)
  item.onChange = (value) => emit('update:item', value)
  component.value = item
  item.mount()
}

onMounted(() => {
  if (context.engine.value) context.schedule(root.value!, () => mount(context.engine.value!))
  else context.pending.add(mount)
})
onBeforeUnmount(() => {
  context.patch.tasks.delete(root.value!)
  context.pending.delete(mount)
  component.value?.destroy()
})
watch(
  () => GridsterUtils.copyOfItem(props.item),
  () => {
    context.schedule(root.value!, () => component.value?.setItem(props.item))
  },
)

defineExpose({ itemComponent: component, bringToFront, sendToBack })
</script>

<template>
  <div
    ref="root"
    class="gridster-item"
    :tabindex="tabIndex"
    @keydown="component?.keyboard?.enabled() && component.keyboard.onKeydown($event)"
    :class="[
      classes,
      {
        'gridster-item-selected': component?.isSelected(),
        'gridster-item-layer-focused': component?.isLayerFocused(),
      },
    ]"
    :style="[readStyle(), { zIndex: component?.zIndex() }]"
  >
    <slot
      :moving="!!component?.isMoving()"
      :resizing="!!component?.isResizing()"
      :selected="!!component?.isSelected()"
      :bring-to-front="bringToFront"
      :send-to-back="sendToBack"
    />
    <div
      v-for="direction in handles"
      :key="direction"
      class="gridster-item-resizable-handler"
      :class="`handle-${direction}`"
      @mousedown="component?.resize.dragStartDelay($event)"
    />
  </div>
</template>
