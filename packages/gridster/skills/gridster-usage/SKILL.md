---
name: gridster-usage
description: Usage guidance for @wry-smile/gridster Vue 3 dashboards. Use when implementing, reviewing, documenting, or troubleshooting consumer-level Gridster usage with Gridster, GridsterItem, useGridster, options, item models, drag, resize, push, swap, compact, empty-cell, multi-layer, RTL, or mobile behavior.
---

# Gridster Usage

Use this skill for consumer-facing work with `@wry-smile/gridster`: building
dashboard examples, wiring item data, updating options, subscribing to hooks,
and troubleshooting drag, resize, push, swap, compact, empty-cell, multi-layer,
RTL, or mobile behavior.

## Public Entry Points

- Components: `Gridster`, `GridsterItem`.
- Composable: `useGridster`.
- Styles: `@wry-smile/gridster/styles.css`.
- Types and enums: `GridsterConfig`, `GridsterItemConfig`, `GridsterInstance`,
  `GridType`, `DisplayGrid`, `CompactType`, `DirTypes`, plus exported event
  payload types.

## Preferred Component Shape

For a dashboard backed by a Vue ref, use `v-model:items` and the scoped
`#item` slot. Use `v-model:selected` for an array of selected item objects.

```vue
<Gridster v-model:items="items" :options="options">
  <template #item="{ item, moving, selected }">
    <Widget :item="item" :moving="moving" :selected="selected" />
  </template>
</Gridster>
```

To set attributes on the card root, render `GridsterItem` in the default slot
and omit `#item`. Provide reactive options through props or `useGridster`.
After mount, use `gridster.api.canPlace`, `gridster.api.addItem` and
`gridster.api.updateItem` for placement results, including pushed items and
failure reasons. The default push implementation follows the reference.
All interactions use the push planner. Use `pushItems`, `pushResizeItems` and `swap` to control collision behavior.

Use stable item keys such as `id`. Avoid using only array indexes for dashboards
that add, remove, sort, or replace items.

## Store and API Usage

- Call `useGridster(options?)` in the dashboard component or in child components
  rendered under `Gridster` to access the nearest provided grid store.
- Child components inside `GridsterItem` can call `useGridsterItem()` to get the
  current item controller; use `useGridster()` alongside it only for grid-level
  actions such as adding sibling items or updating options.
- Use `gridster.items` as the reactive render source for the API-owned
  collection.
- Use `setOptions` or `updateOptions` for runtime option changes.
- Read reactive current options from `gridster.options.value` when building
  computed UI state.
- Use `addItem`, `removeItem`, `updateItem`, and `setItems`; do not mutate
  `gridster.items.value` directly.
- When adding an auto-positioned item, use `x: -1` and `y: -1`.
- Event hooks such as `onItemChange` and `onResizeStop` return unsubscribe
  functions; clean them up when registering outside normal component setup.

## Items Model

When the composable owns the collection, use its collection methods.

- Initialize or replace with `gridster.setItems(items)`.
- Render from `const items = gridster.items`.
- Add with `gridster.addItem(item)`.
- Remove with `gridster.removeItem(matcher)`.
- Patch with `gridster.updateItem(matcher, patchOrUpdater)`.
- Use `gridster.getItemController(matcher)` when code outside item content needs
  item-scoped helpers such as `bringToFront()`, `sendToBack()`, `update()`, or
  `remove()`. Inside item content, prefer `useGridsterItem()`.
- Render `GridsterItem` with `:item="item"`; do not require users to wire
  `@update:item` for normal store write-back.

This lets drag, resize, push, swap, compact, and passive layout changes sync
through the same API path as application commands.

## Interaction Guidance

- Import the package stylesheet once before expecting layout or handles to look
  correct.
- Customize default colors, shadows, handle size, preview color, and transition
  timing by overriding `--gridster-*` CSS variables on `.gridster` or an
  ancestor scope. Do not model visual themes as `GridsterConfig` options.
- Enable drag with `draggable.enabled` and resize with `resizable.enabled`.
- For content with buttons, inputs, menus, or custom controls, use
  `draggable.ignoreContentClass`, `draggable.dragHandleClass`, or event
  propagation guards so content clicks do not start a drag.
- Use `pushItems`, `pushResizeItems`, `swap`, `swapWhileDragging`,
  `compactType`, `allowMultiLayer`, `enableBoundaryControl`, and `dirType`
  deliberately; these options interact and should be tested together.
- Use empty-cell options only when the page needs empty-cell click, drag, drop,
  or context-menu behavior.

## Documentation References

For complete usage docs, read:

- `packages/gridster/README.md`
- `packages/gridster/README.zh-CN.md`

For runnable examples, inspect `playground/src/views`.

## Validation

For package-level changes, prefer:

```bash
pnpm -C packages/gridster build
pnpm -C packages/gridster test
pnpm -C packages/gridster test:e2e
```

For documentation-only changes, at least validate the skill format with the
skill creator quick validator when available.
