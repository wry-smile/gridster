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

export type Listen = (
  target: EventTarget | 'window' | 'document',
  name: string,
  handler: (event: any) => unknown,
  options?: AddEventListenerOptions,
) => () => void
