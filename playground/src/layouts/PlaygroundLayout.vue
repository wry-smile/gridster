<script setup lang="ts">
import {
  ArrowDownToLine,
  ArrowLeftRight,
  BookOpen,
  ChevronsUp,
  Eye,
  Frame,
  GalleryHorizontalEnd,
  GitBranch,
  Home,
  Languages,
  LayoutGrid,
  Maximize2,
  MousePointerSquareDashed,
  Move,
  PackagePlus,
  Scaling,
  Settings2,
  Tag,
  Zap,
} from 'lucide-vue-next'
import { computed } from 'vue'
/**
 * PlaygroundLayout — sidebar nav for the 17 sections, router-outlet on the right.
 * Mirrors angular demo's `<app-root>` layout.
 */
import { RouterLink, RouterView, useRoute } from 'vue-router'

interface NavItem {
  name: string
  label: string
  icon: typeof Home
}

const items: NavItem[] = [
  { name: 'home', label: 'Home', icon: Home },
  { name: 'gridster-next', label: 'Gridster Next', icon: LayoutGrid },
  { name: 'api', label: 'API', icon: BookOpen },
  { name: 'compact', label: 'Compact', icon: LayoutGrid },
  { name: 'display-grid', label: 'Display Grid', icon: Eye },
  { name: 'drag', label: 'Drag', icon: Move },
  { name: 'dynamic-widgets', label: 'Dynamic Widgets', icon: PackagePlus },
  { name: 'empty-cell', label: 'Empty Cell', icon: MousePointerSquareDashed },
  { name: 'grid-events', label: 'Grid Events', icon: Zap },
  { name: 'grid-margins', label: 'Grid Margins', icon: Frame },
  { name: 'grid-sizes', label: 'Grid Sizes', icon: Maximize2 },
  { name: 'grid-types', label: 'Grid Types', icon: GalleryHorizontalEnd },
  { name: 'items', label: 'Items', icon: Tag },
  { name: 'track-by', label: 'Track By', icon: GitBranch },
  { name: 'push', label: 'Push', icon: ArrowDownToLine },
  { name: 'resize', label: 'Resize', icon: Scaling },
  { name: 'swap', label: 'Swap', icon: ArrowLeftRight },
  { name: 'multi-layer', label: 'Multi Layer', icon: ChevronsUp },
  { name: 'misc', label: 'Misc', icon: Settings2 },
  { name: 'rtl', label: 'RTL', icon: Languages },
]

const route = useRoute()
const isActive = (name: string) => route.name === name
const title = computed(() => {
  const found = items.find(i => i.name === route.name)
  return found ? `vue3-gridster · ${found.label}` : 'vue3-gridster playground'
})
</script>

<template>
  <div class="flex h-screen w-screen overflow-hidden">
    <!-- Sidebar -->
    <aside class="w-56 shrink-0 border-r border-slate-200 bg-white flex flex-col">
      <header class="px-4 py-4 border-b border-slate-200">
        <a href="#/" class="flex items-center gap-2 text-slate-900">
          <LayoutGrid :size="22" class="text-sky-600" />
          <span class="font-semibold tracking-tight">vue3-gridster</span>
        </a>
        <p class="mt-1 text-xs text-slate-500">
          Vue3 port of angular-gridster2
        </p>
      </header>
      <nav class="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        <RouterLink
          v-for="i in items"
          :key="i.name"
          :to="{ name: i.name }"
          class="group flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          :class="{ 'bg-sky-50 text-sky-700 font-medium': isActive(i.name) }"
        >
          <component
            :is="i.icon"
            :size="16"
            :class="isActive(i.name) ? 'text-sky-600' : 'text-slate-400 group-hover:text-slate-600'"
          />
          <span>{{ i.label }}</span>
        </RouterLink>
      </nav>
      <footer class="px-4 py-3 border-t border-slate-200 text-xs text-slate-500">
        <p>18 sections · Vue3 + vite + TS</p>
      </footer>
    </aside>

    <!-- Main -->
    <main class="flex-1 flex flex-col overflow-hidden">
      <header class="px-6 py-3 border-b border-slate-200 bg-white">
        <h1 class="text-base font-medium text-slate-800">
          {{ title }}
        </h1>
      </header>
      <section class="flex-1 overflow-auto bg-slate-50">
        <RouterView />
      </section>
    </main>
  </div>
</template>
