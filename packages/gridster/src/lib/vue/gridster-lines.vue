<script setup lang="ts">
import type { Gridster } from '../core/gridster'
import { computed, toValue } from 'vue'

const props = defineProps<{ engine?: Gridster; revision: number | (() => number) }>()
const lines = computed(() => {
  toValue(props.revision)
  const instance = props.engine
  if (!instance) return undefined
  const renderer = instance.gridRenderer
  const visible = instance.$options().displayGrid !== 'none'
  return {
    spacer: renderer.getSpacerStyle(),
    columns: visible
      ? Array.from(instance.gridColumns, (_, i) => renderer.getGridColumnStyle(i))
      : [],
    rows: visible ? Array.from(instance.gridRows, (_, i) => renderer.getGridRowStyle(i)) : [],
  }
})
</script>

<template>
  <div class="gridster-spacer" :style="lines?.spacer" />
  <div v-for="(style, i) in lines?.columns" :key="`c${i}`" class="gridster-column" :style="style" />
  <div v-for="(style, i) in lines?.rows" :key="`r${i}`" class="gridster-row" :style="style" />
</template>
