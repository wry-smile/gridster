import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHashHistory } from 'vue-router'
import PlaygroundLayout from '@/layouts/playground-layout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: PlaygroundLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/home-view.vue') },
      { path: 'gridster', name: 'gridster', component: () => import('@/views/gridster-view.vue') },
      { path: 'api', name: 'api', component: () => import('@/views/api-view.vue') },
      { path: 'compact', name: 'compact', component: () => import('@/views/compact-view.vue') },
      {
        path: 'display-grid',
        name: 'display-grid',
        component: () => import('@/views/display-grid-view.vue'),
      },
      { path: 'drag', name: 'drag', component: () => import('@/views/drag-view.vue') },
      {
        path: 'dynamic-widgets',
        name: 'dynamic-widgets',
        component: () => import('@/views/dynamic-widgets-view.vue'),
      },
      {
        path: 'empty-cell',
        name: 'empty-cell',
        component: () => import('@/views/empty-cell-view.vue'),
      },
      {
        path: 'grid-events',
        name: 'grid-events',
        component: () => import('@/views/grid-events-view.vue'),
      },
      {
        path: 'grid-margins',
        name: 'grid-margins',
        component: () => import('@/views/grid-margins-view.vue'),
      },
      {
        path: 'grid-sizes',
        name: 'grid-sizes',
        component: () => import('@/views/grid-sizes-view.vue'),
      },
      {
        path: 'grid-types',
        name: 'grid-types',
        component: () => import('@/views/grid-types-view.vue'),
      },
      { path: 'items', name: 'items', component: () => import('@/views/items-view.vue') },
      { path: 'track-by', name: 'track-by', component: () => import('@/views/track-by-view.vue') },
      {
        path: 'overlap-conflict',
        name: 'overlap-conflict',
        component: () => import('@/views/overlap-conflict-view.vue'),
      },
      { path: 'push', name: 'push', component: () => import('@/views/push-view.vue') },
      { path: 'resize', name: 'resize', component: () => import('@/views/resize-view.vue') },
      { path: 'swap', name: 'swap', component: () => import('@/views/swap-view.vue') },
      {
        path: 'multi-layer',
        name: 'multi-layer',
        component: () => import('@/views/multi-layer-view.vue'),
      },
      { path: 'misc', name: 'misc', component: () => import('@/views/misc-view.vue') },
      { path: 'rtl', name: 'rtl', component: () => import('@/views/rtl-view.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})
