import { computed as derive, shallowRef } from 'vue'

export type Signal<T> = () => T
export interface WritableSignal<T> {
  (): T
  set: (value: T) => void
  update: (fn: (value: T) => T) => void
}

export function signal<T>(initial: T): WritableSignal<T> {
  const state = shallowRef<T>(initial)
  return Object.assign(() => state.value, {
    set(value: T) {
      state.value = value
    },
    update(fn: (value: T) => T) {
      state.value = fn(state.value)
    },
  })
}

export function computed<T>(getter: () => T): Signal<T> {
  const state = derive(getter)
  return () => state.value
}

export function debounce(callback: () => void, delay: number) {
  let timer: ReturnType<typeof setTimeout>
  let stopped = false
  return {
    next() {
      if (stopped) return
      clearTimeout(timer)
      timer = setTimeout(callback, delay)
    },
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
}

export const dom = {
  addClass(el: Element, name: string) {
    el.classList.add(name)
  },
  removeClass(el: Element, name: string) {
    el.classList.remove(name)
  },
  setStyle(el: Element, name: string, value: string | null) {
    ;(el as HTMLElement).style.setProperty(name, value)
  },
  removeStyle(el: Element, name: string) {
    ;(el as HTMLElement).style.removeProperty(name)
  },
  setAttribute(el: Element, name: string, value: string) {
    el.setAttribute(name, value)
  },
  removeAttribute(el: Element, name: string) {
    el.removeAttribute(name)
  },
  listen(
    target: EventTarget | 'window' | 'document',
    name: string,
    handler: (event: any) => unknown,
    options?: AddEventListenerOptions,
  ) {
    const el = target === 'window' ? window : target === 'document' ? document : target
    const listener = (event: Event) => {
      if (handler(event) === false) event.preventDefault()
    }
    el.addEventListener(name, listener, options)
    return () => el.removeEventListener(name, listener, options)
  },
}

export type DomRenderer = typeof dom
