<script setup lang="ts">
/**
 * Generic button-holder rendering inside a gridster item.
 * Mirrors angular demo's `.button-holder` layout: centered label + remove
 * button, with optional `hasContent` mode showing a clickable content area
 * plus a separate drag-handle button.
 */
import { GripVertical, Trash2 } from 'lucide-vue-next'

interface ItemExtras {
  id: number
  label?: string
  hasContent?: boolean
}

defineProps<{
  item: ItemExtras
  showDragHandle?: boolean
}>()

defineEmits<{
  remove: [ev: MouseEvent | TouchEvent, item: ItemExtras]
}>()
</script>

<template>
  <div class="w-full h-full flex flex-col items-center justify-center p-3 text-center">
    <template v-if="item.hasContent">
      <div class="gridster-item-content text-sm text-slate-700 space-y-1">
        <p>Some content that you can click without dragging the widget.</p>
        <a
          href="https://www.google.com"
          target="_blank"
          rel="noreferrer"
          class="text-sky-600 underline"
        >
          Link to Google
        </a>
      </div>
      <div class="mt-auto flex items-center gap-2 pt-2">
        <button
          v-if="showDragHandle"
          class="drag-handler p-1 hover:bg-slate-100 rounded"
          aria-label="drag handle"
        >
          <GripVertical :size="14" />
        </button>
        <button
          class="p-1 hover:bg-red-100 text-red-600 rounded"
          aria-label="remove"
          @mousedown="$emit('remove', $event, item)"
          @touchstart="$emit('remove', $event, item)"
        >
          <Trash2 :size="14" />
        </button>
      </div>
    </template>
    <template v-else>
      <span class="text-sm text-slate-700">{{ item.label }}</span>
      <button
        class="mt-1 p-1 hover:bg-red-100 text-red-600 rounded"
        aria-label="remove"
        @mousedown="$emit('remove', $event, item)"
        @touchstart="$emit('remove', $event, item)"
      >
        <Trash2 :size="14" />
      </button>
    </template>
  </div>
</template>
