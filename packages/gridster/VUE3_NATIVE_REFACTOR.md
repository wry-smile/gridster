# Vue 3 Native Refactor Plan

This document defines the direction, style rules, and migration steps for
moving `@wry-smile/gridster` from a mostly 1:1 `angular-gridster2` port to a
Vue-native library with an API style closer to `@vue-flow/core`.

The current implementation is intentionally faithful to Angular. The next
phase should keep algorithm compatibility while changing the framework
surface: state, lifecycle, events, refs, slots, and composables should feel
native to Vue 3.

## Goals

- Preserve `angular-gridster2` layout behavior unless a deliberate breaking
  change is documented.
- Make the public usage model Vue-native: component props, `v-model`, slots,
  emits, composables, and typed hooks.
- Replace class-instance reactivity bridges with explicit Vue state and
  computed getters.
- Keep drag, resize, push, swap, compact, empty-cell, mobile, RTL, and
  multi-layer behavior testable in real browsers.
- Allow consumers to control the grid from either template refs or
  `useGridster()`, similar to `useVueFlow()`.

## Non-Goals

- Do not rewrite the layout algorithms first. Algorithms are already the
  highest-fidelity part of the port.
- Do not remove the existing `<Gridster>` / `<GridsterItem>` API in the first
  migration phase.
- Do not introduce global stores such as Pinia. The store should be local,
  injectable, and disposable by Vue scope.
- Do not depend on browser-only state during setup. SSR-safe guards should be
  preserved where practical.
- Do not chase cosmetic playground redesign during architecture migration.

## Target Usage

The long-term usage should support both declarative and composable styles.

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Gridster, GridsterItem, useGridster } from '@wry-smile/gridster'
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'

interface Widget extends GridsterItemConfig {
  id: string
  title: string
}

const widgets = ref<Widget[]>([])
const options = reactive<GridsterConfig>({
  draggable: { enabled: true },
  resizable: { enabled: true },
  pushItems: true,
})

const gridster = useGridster()

gridster.onItemChange(({ item }) => {
  console.log('item changed', item)
})
</script>

<template>
  <Gridster v-model:items="widgets" :options="options">
    <GridsterItem
      v-for="widget in widgets"
      :key="widget.id"
      :item="widget"
    >
      {{ widget.title }}
    </GridsterItem>
  </Gridster>
</template>
```

Template-ref usage should remain available:

```ts
gridsterRef.value?.fit()
gridsterRef.value?.calculateLayout()
gridsterRef.value?.getFirstPossiblePosition(item)
```

## API Style Rules

- Prefer composables over exported core classes for app-level control.
- Export Vue components as primary names: `Gridster`, `GridsterItem`,
  `GridsterPreview`.
- Export algorithm/core classes only as advanced APIs with `Core` suffix:
  `GridsterCore`, `GridsterItemCore`.
- Public composables should be named `useGridster`, `useGridsterItem`,
  `useGridsterStore`, or narrowly by behavior such as `useGridsterDrag`.
- Events should have Vue-style emit names in components and camelCase hook
  names in composables:
  - Component emit: `item-change`
  - Hook: `onItemChange`
- Prefer `v-model:items` for layout item mutation, with `items` prop fallback.
- Keep `options` as a single object for compatibility, but expose typed
  derived refs in the store.
- Avoid requiring users to import internal classes for common operations.

## Directory Shape

Target structure:

```text
packages/gridster/src/lib/
  components/
    Gridster.vue
    GridsterItem.vue
    GridsterPreview.vue
  composables/
    useGridster.ts
    useGridsterItem.ts
    useGridsterDrag.ts
    useGridsterResize.ts
    useGridsterLayout.ts
  context/
    index.ts
  store/
    actions.ts
    getters.ts
    hooks.ts
    index.ts
    state.ts
  algorithms/
    compact.ts
    push.ts
    pushResize.ts
    swap.ts
    renderer.ts
    utils.ts
  types/
    config.ts
    item.ts
    hooks.ts
    store.ts
  index.ts
```

Migration can keep old filenames temporarily, but new code should move toward
this shape.

## Store Model

The store should be created by `useGridster(options?)` and provided by
`<Gridster>`. It should be local by default and optionally addressable by id.

Store responsibilities:

- Own reactive state: items, options, dimensions, columns, rows, mobile,
  drag/resize status, preview item, registered item elements.
- Own computed getters: effective options, visible grid lines, item lookup,
  canDrag/canResize, display-grid state.
- Own actions: calculate layout, resize, add/remove/register item, move item,
  resize item, compact, push, swap, bring/send layer, find possible position.
- Own hooks: init, destroy, grid size change, item init/change/resize/remove,
  drag start/drag/drag stop, resize start/resize/resize stop, empty-cell
  events.

Components should not patch store methods for reactivity. They should render
from store refs/computed values directly.

## State Rules

- Use `shallowRef` for DOM elements, class-like algorithm helpers, maps, and
  large arrays when deep tracking is unnecessary.
- Use `reactive` for store state that Vue should track structurally.
- Use `computed` for all derived values that currently require
  `layoutVersion` bumps.
- Use `watch` only at integration boundaries: props into store, model sync,
  DOM size observers, and cleanup.
- Avoid `JSON.parse(JSON.stringify(...))` for option cloning in new code.
  Prefer explicit default factories and shallow/deep merge utilities.
- Store state should be disposable via effect scope cleanup.

## Event And Hook Rules

Adopt a hook model similar to Vue Flow:

```ts
const {
  onInit,
  onItemChange,
  onDragStart,
  onDragStop,
} = useGridster()
```

Rules:

- Hooks should be typed and unsubscribe automatically on scope dispose.
- Component emits should be backed by the same hook pipeline.
- Existing `GridsterConfig` callbacks should be bridged during migration, but
  new documentation should prefer hooks and emits.
- Drag/resize stop hooks may return `false` or `Promise<false>` to cancel
  when compatibility requires it.

## Component Rules

`Gridster.vue` should eventually:

- Create or reuse a store through `useGridster(props)`.
- Provide the store synchronously in setup.
- Own root DOM ref and resize observer.
- Render grid lines from computed store getters.
- Render preview from store state.
- Expose store actions via `defineExpose`.

`GridsterItem.vue` should eventually:

- Register itself with the store on mount and unregister on unmount.
- Bind style from computed item layout state.
- Use pointer event composables for drag/resize.
- Expose item-level actions such as `bringToFront`, `sendToBack`,
  `canBeDragged`, and `canBeResized`.

## Algorithm Boundary

Algorithms should become pure or near-pure modules over plain data:

- Input: effective options, item list, active item, grid dimensions.
- Output: mutations or patches that the store applies.
- No direct DOM access.
- No Vue imports inside algorithm files.
- No component refs inside algorithm files.

DOM-specific work belongs in components or composables:

- Pointer events
- Resize observer
- Scroll handling
- Element style application
- Empty-cell event binding

## Compatibility Rules

Keep these stable during the migration:

- Import names: `Gridster`, `GridsterItem`, `GridsterConfig`,
  `GridsterItemConfig`, `GridType`, `DisplayGrid`, `CompactType`, `DirTypes`.
- Required CSS import path: `@wry-smile/gridster/styles.css`.
- Existing options names and default values.
- Existing item shape: `x`, `y`, `cols`, `rows`, plus per-item overrides.
- Existing collision behavior for push, swap, compact, and resize.

Breaking changes must be explicit in a migration note.

## Testing Rules

Every migration step must keep these commands passing:

```sh
pnpm -C packages/gridster typecheck
pnpm -C packages/gridster test
pnpm -C packages/gridster test:e2e
pnpm -C packages/gridster build
```

Test strategy:

- Unit tests cover pure layout algorithms and store actions.
- Component tests cover provide/inject, slot rendering, emits, and model sync.
- Playwright covers real pointer behavior: drag, resize, swap, push,
  boundary control, mobile stacking, and destroy races.
- Avoid jsdom tests for behavior that depends on real layout measurement.

## Migration Phases

### Phase 0: Baseline Freeze

- Confirm current branch starts from passing tests.
- Record known differences in `ANGULAR_VS_VUE3.md`.
- Do not change public behavior.

### Phase 1: Public API Contract

- Define new exported types for store, actions, getters, hooks, and events.
- Add `useGridster()` API shape without replacing internals yet.
- Document declarative and composable usage side by side.

### Phase 2: Store Shell

- Introduce `store/state.ts`, `store/actions.ts`, `store/getters.ts`,
  `store/hooks.ts`.
- Move option merging and lifecycle callbacks into the store.
- Keep existing `GridsterCore` as an internal engine adapter.

### Phase 3: Component Rewire

- Make `Gridster.vue` render from store state instead of `layoutVersion` and
  monkey-patched methods.
- Make `GridsterItem.vue` register through the store instead of owning a full
  core item class lifecycle.
- Keep compatibility emits and template refs.

### Phase 4: Interaction Composables

- Extract drag, resize, scroll, and empty-cell handling into composables.
- Prefer Pointer Events where compatible; keep mouse/touch fallback only if
  tests prove it is required.
- Ensure timers and listeners are scope-disposed.

### Phase 5: Algorithm Extraction

- Move compact, push, push-resize, swap, renderer, and positioning logic into
  algorithm modules that do not import Vue or touch DOM.
- Replace mutable class coupling with explicit inputs and patches where
  practical.

### Phase 6: Cleanup And Deprecation

- Remove `wrapForReactivity`.
- Remove core class dependencies from normal component flow.
- Mark advanced core exports as internal/compat APIs in docs.
- Update README, Chinese README, and skill docs to the new usage style.

## Review Checklist

Before merging a phase:

- Public behavior matches current tests.
- New APIs are documented with one minimal example.
- No component method monkey-patching is introduced.
- New files follow the target directory shape.
- Hooks and listeners clean up on scope dispose.
- Browser behavior is covered by Playwright when layout measurement matters.
- Core algorithms do not import Vue.

## Open Decisions

- Whether `useGridster()` should create a store outside `<Gridster>` or only
  inject an existing one by default.
- Whether `v-model:items` should become the preferred API immediately or stay
  documented as advanced until model sync is proven stable.
- Whether to keep mouse/touch event split or migrate to Pointer Events.
- Whether plugin-like child components should be introduced later, for example
  `<GridsterControls>` or `<GridsterMiniMap>`.
