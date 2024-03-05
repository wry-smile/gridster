<script setup lang="ts">
import type { GridsterItemPropsType } from './types/props'
import { useGridsterItemInstance } from './hooks/useGridsterItemInstance';
import { GirdsterItemEmits } from './props';
import { toRef } from 'vue';

const props = defineProps<GridsterItemPropsType>()
const emits = defineEmits<GirdsterItemEmits>()

const instance = useGridsterItemInstance(props, emits)
const { gridsterItemElRef, resize } = instance
const resizeEnabled = toRef(resize?.resizeEnabled)
</script>

<template>
  <div ref="gridsterItemElRef" class="gridster-item">
    <div v-if="resize?.resizableHandles.s && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-s" />
    <div v-if="resize?.resizableHandles.e && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-e" />
    <div v-if="resize?.resizableHandles.n && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-n" />
    <div v-if="resize?.resizableHandles.w && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-w" />
    <div v-if="resize?.resizableHandles.se && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-se" />
    <div v-if="resize?.resizableHandles.ne && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-ne" />
    <div v-if="resize?.resizableHandles.sw && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-sw" />
    <div v-if="resize?.resizableHandles.nw && resizeEnabled" @mousedown="resize?.dragStartDelay"
      @touchstart="resize?.dragStartDelay" class="gridster-item-resizable-handler handle-nw" />
    <slot />
  </div>
</template>

<style lang="css">
.gridster-item {
  box-sizing: border-box;
  z-index: 1;
  position: absolute;
  overflow: hidden;
  transition: .3s;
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
  box-shadow: 0 0 5px 5px rgba(0, 0, 0, .2), 0 6px 10px 0 rgba(0, 0, 0, .14), 0 1px 18px 0 rgba(0, 0, 0, .12);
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
  border-color: transparent transparent #ccc
}
</style>
