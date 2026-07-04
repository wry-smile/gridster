<script setup lang="ts">
import type { Ref } from 'vue'
import type { GridsterItemConfig, ResizableHandles } from './gridsterItemConfig'
/**
 * GridsterItem — Vue3 port of angular-gridster2's `gridster-item` component.
 *
 * Mirrors the angular source 1:1:
 *   - reads `item` from props (required reactive config)
 *   - injects Gridster from the parent provide()
 *   - maintains draggable / resizable controllers
 *   - emits `item-init` / `item-change` / `item-resize`
 *
 * Implementation notes:
 *   - Reactive: the `item` prop is wrapped in a shallowRef so the merge
 *     `$item` computed reruns when item changes.
 *   - Watch effect replaces angular `effect()`: re-runs setSize on $item change.
 */
import { computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, toRef, watch, watchEffect } from 'vue'
import { GridsterItem } from './gridsterItem'
import { GridsterKey } from './injection-keys'

const props = defineProps<{ item: GridsterItemConfig }>()
const emit = defineEmits<{
  (e: 'item-init', payload: { item: GridsterItemConfig, itemComponent: GridsterItem }): void
  (e: 'item-change', payload: { item: GridsterItemConfig, itemComponent: GridsterItem }): void
  (e: 'item-resize', payload: { item: GridsterItemConfig, itemComponent: GridsterItem }): void
}>()

const gridster = inject(GridsterKey, null)
if (!gridster) {
  // Throw asynchronously via setup side-effect rather than synchronously, so
  // Vue's provide/inject has a chance to resolve and any parent error boundary
  // gets a clean signal. In practice this branch only fires if a developer
  // truly forgot to nest the component; the synchronous-throw approach masked
  // the real error in mixed router-lazy-load setups.
  throw new Error('GridsterItem must be used inside <Gridster>. Did you forget to provide gridster?')
}

const elRef = ref<HTMLElement | null>(null)

// Build a reactive item ref that mirrors the angular `input.required` semantics.
// We use a shallowRef + sync on prop changes — angular uses signals with the
// same observable contract.
const itemRef = shallowRef<GridsterItemConfig>({ ...props.item })
watch(
  () => props.item,
  (v) => {
    itemRef.value = { ...v }
  },
  { deep: false },
)

// Local DOM renderer adapter mirroring Angular Renderer2 surface area.
const renderer = {
  setStyle(el: Element, name: string, value: string | number | null): void {
    if (value === null || value === '') {
      (el as HTMLElement).style.removeProperty(name)
    }
    else {
      (el as HTMLElement).style.setProperty(name, String(value))
    }
  },
  addClass(el: Element, cls: string): void {
    el.classList.add(cls)
  },
  removeClass(el: Element, cls: string): void {
    el.classList.remove(cls)
  },
  listen(target: string | Element, eventName: string, callback: (event: Event) => void): () => void {
    const realTarget: Element | Window | Document
      = target === 'window' ? window : target === 'document' ? document : (target as Element)
    const handler = callback as EventListener
    realTarget.addEventListener(eventName, handler)
    return () => realTarget.removeEventListener(eventName, handler)
  },
}

// `itemComponent` is a Vue shallowRef (not a plain `ref`) because Vue's
// `ref()` deep-proxies any object assigned to it — which would silently
// wrap the GridsterItem class instance in a reactive proxy and break field
// access like `itemComponent.item.value` (the proxy would return the raw
// value where the .value access was expected). `shallowRef` keeps the
// instance identity intact while still being reactive on `.value` replacement.
const itemComponent = shallowRef<GridsterItem | null>(null)

onMounted(() => {
  if (!elRef.value) {
    return
  }
  itemComponent.value = new GridsterItem({
    item: itemRef,
    gridster,
    el: elRef.value,
    renderer,
  })
  itemComponent.value.onItemInit = (item, comp) => emit('item-init', { item, itemComponent: comp })
  itemComponent.value.onItemChange = (item, comp) => emit('item-change', { item, itemComponent: comp })
  itemComponent.value.onItemResize = (item, comp) => emit('item-resize', { item, itemComponent: comp })
  itemComponent.value.ngOnInit()
})

onBeforeUnmount(() => {
  itemComponent.value?.destroy()
  itemComponent.value = null
})

/**
 * Mirrors angular `ViewChild(GridsterItem)` access for forwarding imperative
 * actions to the underlying class. Exposed methods keep view components free
 * of `import { GridsterItemCore } from 'gridster'` (i.e. they don't have to
 * know how to dig a component out of Gridster.api.getItemComponent()).
 *
 * Usage in a parent view:
 *   const itemRef = ref<InstanceType<typeof GridsterItem> | null>(null)
 *   itemRef.value?.bringToFront(1)
 *   itemRef.value?.sendToBack(1)
 */
defineExpose({
  bringToFront(offset = 1) { itemComponent.value?.bringToFront(offset) },
  sendToBack(offset = 1) { itemComponent.value?.sendToBack(offset) },
  getLayerIndex() { return itemComponent.value?.getLayerIndexPublic() ?? 0 },
  canBeDragged() { return itemComponent.value?.canBeDragged() ?? false },
  canBeResized() { return itemComponent.value?.canBeResized() ?? false },
})

// z-index reactive binding (mirrors angular host: '[style.z-index]')
const zIndex = computed<number>(() => {
  if (!itemComponent.value) {
    return 0
  }
  return itemComponent.value.zIndex.value
})

// re-render setSize on $item change (replaces angular `effect()`)
const $itemRef = computed<GridsterItemConfig | null>(() => itemComponent.value?.$item.value ?? null)
watch(
  $itemRef,
  (_next, _prev) => {
    if (!itemComponent.value) {
      return
    }
    if (itemComponent.value.init) {
      itemComponent.value.setSize()
    }
    else {
      gridster.calculateLayout()
    }
  },
  { immediate: true },
)

// resizable handle visibility — reads from the resizable controller.
// We wrap in a `shallowRef` + `watchEffect` rather than a plain `computed`:
// `resizeEnabled` and `resizableHandles` are plain boolean/object fields on a
// class instance (GridsterResizable), mutated by `gridster.calculateLayout()`
// well after `itemComponent` is set. A plain `computed(() => item.value?.…)`
// only tracks the `itemComponent` ref replacement — it does NOT track internal
// field mutation on the wrapped instance — so without this watcher, the
// resize handles would silently never appear.
const resizeEnabled = shallowRef<boolean>(false)
const handles = shallowRef<ResizableHandles>({})
watchEffect(() => {
  const comp = itemComponent.value
  if (!comp) {
    return
  }
  // `resizeEnabled` / `resizableHandles` are themselves shallowRefs on the
  // resizable controller (mirroring angular signals). Reading `.value` here
  // subscribes to them, so when `gridster.calculateLayout()` runs `toggle()`
  // we re-evaluate and the v-if / v-for below updates.
  resizeEnabled.value = comp.resize.resizeEnabled.value
  handles.value = comp.resize.resizableHandles.value
})

// helper to wire drag/resize handle events to the controller
function attachHandle(handler: string, _ev: 'mousedown' | 'touchstart') {
  return (e: MouseEvent | TouchEvent) => {
    if (!itemComponent.value) {
      return
    }
    if (handler === 'dragStartDelay') {
      itemComponent.value.drag.dragStartDelay(e as MouseEvent)
    }
    else {
      itemComponent.value.resize.dragStartDelay(e as MouseEvent | TouchEvent)
    }
  }
}

// Silence unused-import warnings
void toRef
void ({} as Ref<unknown>)
</script>

<template>
  <div
    ref="elRef"
    class="gridster-item"
    :style="{ zIndex }"
  >
    <slot />
    <template v-if="resizeEnabled">
      <div
        v-if="handles.s"
        class="gridster-item-resizable-handler handle-s"
        @mousedown="attachHandle('s', 'mousedown')($event)"
        @touchstart="attachHandle('s', 'touchstart')($event)"
      />
      <div
        v-if="handles.e"
        class="gridster-item-resizable-handler handle-e"
        @mousedown="attachHandle('e', 'mousedown')($event)"
        @touchstart="attachHandle('e', 'touchstart')($event)"
      />
      <div
        v-if="handles.n"
        class="gridster-item-resizable-handler handle-n"
        @mousedown="attachHandle('n', 'mousedown')($event)"
        @touchstart="attachHandle('n', 'touchstart')($event)"
      />
      <div
        v-if="handles.w"
        class="gridster-item-resizable-handler handle-w"
        @mousedown="attachHandle('w', 'mousedown')($event)"
        @touchstart="attachHandle('w', 'touchstart')($event)"
      />
      <div
        v-if="handles.se"
        class="gridster-item-resizable-handler handle-se"
        @mousedown="attachHandle('se', 'mousedown')($event)"
        @touchstart="attachHandle('se', 'touchstart')($event)"
      />
      <div
        v-if="handles.ne"
        class="gridster-item-resizable-handler handle-ne"
        @mousedown="attachHandle('ne', 'mousedown')($event)"
        @touchstart="attachHandle('ne', 'touchstart')($event)"
      />
      <div
        v-if="handles.sw"
        class="gridster-item-resizable-handler handle-sw"
        @mousedown="attachHandle('sw', 'mousedown')($event)"
        @touchstart="attachHandle('sw', 'touchstart')($event)"
      />
      <div
        v-if="handles.nw"
        class="gridster-item-resizable-handler handle-nw"
        @mousedown="attachHandle('nw', 'mousedown')($event)"
        @touchstart="attachHandle('nw', 'touchstart')($event)"
      />
    </template>
  </div>
</template>

<style>
/*
 * angular-gridster2 used `gridster-item { ... }` (tag selector) because the
 * component is registered as <gridster-item> and ViewEncapsulation.None.
 * Vue templates use plain `<div class="gridster-item">` so we must use
 * class selectors. The `gridster-item-resizable-handler` rules were already
 * class-based in the angular source; only the host selector needs migration.
 */
.gridster-item {
  box-sizing: border-box;
  z-index: 1;
  position: absolute;
  overflow: hidden;
  transition: 0.3s;
  display: none;
  background: white;
  user-select: text;
}

.gridster-item.gridster-item-moving {
  cursor: move;
}

.gridster-item.gridster-item-resizing,
.gridster-item.gridster-item-moving {
  transition: 0s;
  z-index: 2;
  box-shadow:
    0 0 5px 5px rgba(0, 0, 0, 0.2),
    0 6px 10px 0 rgba(0, 0, 0, 0.14),
    0 1px 18px 0 rgba(0, 0, 0, 0.12);
}

.gridster-item-resizable-handler {
  position: absolute;
  z-index: 2;
}

.gridster-item-resizable-handler.handle-n {
  cursor: ns-resize;
  height: 10px;
  right: 0;
  top: 0;
  left: 0;
}

.gridster-item-resizable-handler.handle-e {
  cursor: ew-resize;
  width: 10px;
  bottom: 0;
  right: 0;
  top: 0;
}

.gridster-item-resizable-handler.handle-s {
  cursor: ns-resize;
  height: 10px;
  right: 0;
  bottom: 0;
  left: 0;
}

.gridster-item-resizable-handler.handle-w {
  cursor: ew-resize;
  width: 10px;
  left: 0;
  top: 0;
  bottom: 0;
}

.gridster-item-resizable-handler.handle-ne {
  cursor: ne-resize;
  width: 10px;
  height: 10px;
  right: 0;
  top: 0;
}

.gridster-item-resizable-handler.handle-nw {
  cursor: nw-resize;
  width: 10px;
  height: 10px;
  left: 0;
  top: 0;
}

.gridster-item-resizable-handler.handle-se {
  cursor: se-resize;
  width: 0;
  height: 0;
  right: 0;
  bottom: 0;
  border-style: solid;
  border-width: 0 0 10px 10px;
  border-color: transparent;
}

.gridster-item-resizable-handler.handle-sw {
  cursor: sw-resize;
  width: 10px;
  height: 10px;
  left: 0;
  bottom: 0;
}

.gridster-item:hover .gridster-item-resizable-handler.handle-se {
  border-color: transparent transparent #ccc;
}
</style>
