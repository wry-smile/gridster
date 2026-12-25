<script setup lang="ts">
/**
 * A small badge used in option panels to call out a route-scoped footer like
 * "Push North / Push South" — matches the angular demos' visual density.
 */
defineProps<{ label: string }>()
</script>

<template>
  <span
    class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200"
  >
    {{ label }}
  </span>
</template>
