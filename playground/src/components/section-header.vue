<script setup lang="ts">
/**
 * Reusable section header for playground pages — gives consistent look across
 * the 17 demo pages without each having to write the same markup.
 */
defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="px-6 pt-5 pb-3 border-b border-slate-200 bg-white">
    <h2 class="text-lg font-semibold text-slate-900">
      {{ title }}
    </h2>
    <p v-if="subtitle" class="mt-0.5 text-sm text-slate-500">
      {{ subtitle }}
    </p>
  </div>
</template>
