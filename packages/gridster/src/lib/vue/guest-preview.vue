<script setup lang="ts">
import type { GridsterItemConfig } from '../core/gridster-item-config'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { GridsterPreview } from '../core/gridster-preview'
import { useContext } from './context'

const props = defineProps<{ place: GridsterItemConfig }>()
const root = useTemplateRef<HTMLElement>('root')
const { engine } = useContext()
let preview: GridsterPreview
onMounted(() => {
  preview = new GridsterPreview(root.value!, engine.value!, () => props.place)
  engine.value!.extraPreviews.add(preview)
  preview.redraw()
})
watch(
  () => props.place,
  () => preview.redraw(),
)
onBeforeUnmount(() => engine.value?.extraPreviews.delete(preview))
</script>

<template>
  <div ref="root" class="gridster-preview gridster-preview-group" />
</template>
