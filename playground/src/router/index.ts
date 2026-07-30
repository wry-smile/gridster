import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHashHistory } from 'vue-router'
import PlaygroundLayout from '@/layouts/PlaygroundLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: PlaygroundLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      { path: 'gridster', name: 'gridster', component: () => import('@/views/GridsterView.vue') },
      { path: 'api', name: 'api', component: () => import('@/views/ApiView.vue') },
      { path: 'compact', name: 'compact', component: () => import('@/views/CompactView.vue') },
      { path: 'display-grid', name: 'display-grid', component: () => import('@/views/DisplayGridView.vue') },
      { path: 'drag', name: 'drag', component: () => import('@/views/DragView.vue') },
      { path: 'dynamic-widgets', name: 'dynamic-widgets', component: () => import('@/views/DynamicWidgetsView.vue') },
      { path: 'empty-cell', name: 'empty-cell', component: () => import('@/views/EmptyCellView.vue') },
      { path: 'grid-events', name: 'grid-events', component: () => import('@/views/GridEventsView.vue') },
      { path: 'grid-margins', name: 'grid-margins', component: () => import('@/views/GridMarginsView.vue') },
      { path: 'grid-sizes', name: 'grid-sizes', component: () => import('@/views/GridSizesView.vue') },
      { path: 'grid-types', name: 'grid-types', component: () => import('@/views/GridTypesView.vue') },
      { path: 'items', name: 'items', component: () => import('@/views/ItemsView.vue') },
      { path: 'track-by', name: 'track-by', component: () => import('@/views/TrackByView.vue') },
      { path: 'overlap-conflict', name: 'overlap-conflict', component: () => import('@/views/OverlapConflictView.vue') },
      { path: 'push', name: 'push', component: () => import('@/views/PushView.vue') },
      { path: 'resize', name: 'resize', component: () => import('@/views/ResizeView.vue') },
      { path: 'swap', name: 'swap', component: () => import('@/views/SwapView.vue') },
      { path: 'multi-layer', name: 'multi-layer', component: () => import('@/views/MultiLayerView.vue') },
      { path: 'misc', name: 'misc', component: () => import('@/views/MiscView.vue') },
      { path: 'rtl', name: 'rtl', component: () => import('@/views/RtlView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})
