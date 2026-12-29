<script setup lang="ts">
/**
 * Reusable gridster-stage wrapper — provides a known container size so the
 * demo gridster has a consistent viewport.
 *
 * Usage:
 *   <GridsterStage>
 *     <Gridster :options="...">...</Gridster>
 *   </GridsterStage>
 */
withDefaults(
  defineProps<{
    height?: string
    padded?: boolean
  }>(),
  {
    height: '520px',
    padded: true,
  },
)
</script>

<template>
  <div
    class="border border-slate-200 rounded-md bg-white overflow-hidden"
    :style="{ height }"
    :class="padded ? 'm-6' : ''"
  >
    <slot />
  </div>
</template>
