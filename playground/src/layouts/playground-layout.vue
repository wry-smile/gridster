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
  ShieldAlert,
  Scaling,
  Settings2,
  Tag,
  Zap,
} from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'

interface NavItem {
  name: string
  label: string
  icon: typeof Home
}

const items: NavItem[] = [
  { name: 'home', label: 'Home', icon: Home },
  { name: 'gridster', label: 'Gridster', icon: LayoutGrid },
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
  { name: 'overlap-conflict', label: 'Overlap Conflict', icon: ShieldAlert },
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
  const found = items.find((i) => i.name === route.name)
  return found ? `vue3-gridster · ${found.label}` : 'vue3-gridster playground'
})
</script>

<template>
  <div class="flex h-screen w-screen flex-col overflow-hidden md:flex-row">
    <!-- Sidebar -->
    <aside
      class="flex max-h-44 w-full shrink-0 flex-col border-b border-slate-200 bg-white md:h-full md:max-h-none md:w-56 md:border-b-0 md:border-r"
    >
      <header class="px-4 py-3 border-b border-slate-200 md:py-4">
        <a href="#/" class="flex items-center gap-2 text-slate-900">
          <LayoutGrid :size="22" class="text-sky-600" />
          <span class="font-semibold tracking-tight">vue3-gridster</span>
        </a>
        <p class="mt-1 hidden text-xs text-slate-500 md:block">Acceptance suite for gridster</p>
      </header>
      <nav
        class="flex gap-1 overflow-x-auto px-2 py-2 md:block md:flex-1 md:space-y-0.5 md:overflow-x-hidden md:overflow-y-auto md:py-3"
      >
        <RouterLink
          v-for="i in items"
          :key="i.name"
          :to="{ name: i.name }"
          class="group flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:w-full md:shrink"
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
      <footer class="hidden px-4 py-3 border-t border-slate-200 text-xs text-slate-500 md:block">
        <p>{{ items.length }} sections · Vue3 + vite + TS</p>
      </footer>
    </aside>

    <!-- Main -->
    <main class="flex min-h-0 flex-1 flex-col overflow-hidden">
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
