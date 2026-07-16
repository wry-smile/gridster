# gridster porting baseline

`gridster` is a Vue 3 port of `reference/angular-gridster2/projects/angular-gridster2/src/lib`.

## Source policy

- Angular source files under `reference/angular-gridster2/projects/angular-gridster2/src/lib` are the implementation baseline.
- `packages/gridster` is only a compatibility and regression reference. It must not be used as the primary implementation source.
- Vue-specific code should only adapt Angular concepts that have no direct Vue equivalent, such as Angular signals, dependency injection, `Renderer2`, `NgZone`, and templates.

## File mapping

| Angular source                                            | gridster target                                                       | Status                                                                                  |
| --------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `gridsterConfig.ts`                                       | `src/lib/core/gridsterConfig.ts`                                      | synced, format adapted                                                                  |
| `gridsterItemConfig.ts`                                   | `src/lib/core/gridsterItemConfig.ts`                                  | synced, format adapted                                                                  |
| `gridsterConfig.constant.ts`                              | `src/lib/core/gridsterConfig.constant.ts`                             | synced, comments trimmed                                                                |
| `gridsterUtils.ts`                                        | `src/lib/core/gridsterUtils.ts`                                       | synced, format adapted                                                                  |
| `gridster.ts`                                             | `src/lib/core/gridster.ts`, `src/lib/components/Gridster.vue`         | synced, Vue grid-change adapter tested                                                  |
| `gridsterItem.ts`                                         | `src/lib/core/gridsterItem.ts`, `src/lib/components/GridsterItem.vue` | synced, Vue prop/state-change adapter tested                                            |
| `gridster.html`                                           | `src/lib/components/Gridster.vue`                                     | synced, Vue directive/class adapter applied                                             |
| `gridsterItem.html`                                       | `src/lib/components/GridsterItem.vue`                                 | synced, Vue directive/class adapter applied                                             |
| `gridster.css`, `gridsterItem.css`, `gridsterPreview.css` | `src/lib/styles.css`                                                  | synced, tag selectors adapted to Vue classes                                            |
| `gridsterPreview.ts`                                      | `src/lib/components/GridsterPreview.vue`                              | synced, Vue element ref adapter applied                                                 |
| `gridsterCompact.ts`                                      | `src/lib/core/gridsterCompact.ts`                                     | synced, format adapted                                                                  |
| `gridsterDraggable.ts`                                    | `src/lib/core/gridsterDraggable.ts`                                   | synced, Angular zone/cdRef replaced by direct listener and tested state-change adapter  |
| `gridsterEmptyCell.ts`                                    | `src/lib/core/gridsterEmptyCell.ts`                                   | synced, Angular zone/cdRef replaced by direct listener and grid-change adapter          |
| `gridsterPush.ts`                                         | `src/lib/core/gridsterPush.ts`                                        | synced, format adapted                                                                  |
| `gridsterPushResize.ts`                                   | `src/lib/core/gridsterPushResize.ts`                                  | synced, format adapted                                                                  |
| `gridsterRenderer.ts`                                     | `src/lib/core/gridsterRenderer.ts`                                    | synced, format and renderer adapter adapted                                             |
| `gridsterRendererTypes.ts`                                | `src/lib/core/gridsterRendererTypes.ts`                               | synced, format adapted                                                                  |
| `gridsterResizable.ts`                                    | `src/lib/core/gridsterResizable.ts`                                   | synced, Angular zone/signal replaced by direct listener and tested state-change adapter |
| `gridsterResizeEventType.ts`                              | `src/lib/core/gridsterResizeEventType.ts`                             | synced, format adapted                                                                  |
| `gridsterScroll.ts`                                       | `src/lib/core/gridsterScroll.ts`                                      | synced, SSR-safe animation adapter added                                                |
| `gridsterSwap.ts`                                         | `src/lib/core/gridsterSwap.ts`                                        | synced, format adapted                                                                  |

## Vue adaptation rules

- Angular `input.required<T>()` becomes a Vue prop and a plain getter method in the core class.
- Angular `computed()` values stay getter-like in the core class; Vue components may cache only when they also refresh on prop changes.
- Angular `output()` events become optional callback hooks on the core class and Vue emits in the SFC adapter.
- Angular `calculateLayout$.next()` is kept as a thin subject-like adapter that schedules Vue layout work.
- Angular `Renderer2` becomes `GridsterDomRenderer`.
- Angular templates are copied structurally, with Vue directives replacing `@if`, event bindings, and content projection.
