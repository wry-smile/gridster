import type { ComputedRef, ShallowRef } from 'vue'
import { computed, shallowRef } from 'vue'

export type GridsterRenderStyle = Record<string, string>
export type GridsterRenderClassMap = Record<string, boolean>
export type GridsterStyleValue = string | number | null

export interface GridsterRenderState {
  style: GridsterRenderStyle
  classMap: GridsterRenderClassMap
}

export interface GridsterRender {
  readonly state: ShallowRef<GridsterRenderState>
  readonly style: ComputedRef<GridsterRenderStyle>
  readonly classMap: ComputedRef<GridsterRenderClassMap>
  setStyle: (name: string, value: GridsterStyleValue) => void
  setStyles: (styles: Record<string, GridsterStyleValue>) => void
  addClass: (className: string) => void
  removeClass: (className: string) => void
  toggleClass: (className: string, force: boolean) => void
}

export function createGridsterRender(state: GridsterRenderState = { style: {}, classMap: {} }): GridsterRender {
  const renderState = shallowRef(state)
  const style = computed(() => renderState.value.style)
  const classMap = computed(() => renderState.value.classMap)

  function normalizeStyleValue(value: GridsterStyleValue): string {
    return value === null ? '' : String(value)
  }

  function setStyle(name: string, value: GridsterStyleValue): void {
    const normalized = normalizeStyleValue(value)
    if (renderState.value.style[name] === normalized) {
      return
    }
    renderState.value = {
      ...renderState.value,
      style: {
        ...renderState.value.style,
        [name]: normalized,
      },
    }
  }

  function setStyles(styles: Record<string, GridsterStyleValue>): void {
    const normalized: GridsterRenderStyle = {}
    let changed = false
    for (const [name, value] of Object.entries(styles)) {
      normalized[name] = normalizeStyleValue(value)
      changed ||= renderState.value.style[name] !== normalized[name]
    }
    if (!changed) {
      return
    }
    renderState.value = {
      ...renderState.value,
      style: {
        ...renderState.value.style,
        ...normalized,
      },
    }
  }

  function addClass(className: string): void {
    if (!className || renderState.value.classMap[className] === true) {
      return
    }
    renderState.value = {
      ...renderState.value,
      classMap: {
        ...renderState.value.classMap,
        [className]: true,
      },
    }
  }

  function removeClass(className: string): void {
    if (!className || renderState.value.classMap[className] === false) {
      return
    }
    renderState.value = {
      ...renderState.value,
      classMap: {
        ...renderState.value.classMap,
        [className]: false,
      },
    }
  }

  function toggleClass(className: string, force: boolean): void {
    if (force) {
      addClass(className)
    }
    else {
      removeClass(className)
    }
  }

  return {
    state: renderState,
    style,
    classMap,
    setStyle,
    setStyles,
    addClass,
    removeClass,
    toggleClass,
  }
}
