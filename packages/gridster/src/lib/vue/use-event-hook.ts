import { getCurrentScope, onScopeDispose, shallowReactive } from 'vue'

export interface EventHook<T> {
  on: (handler: (payload: T) => void) => () => void
  trigger: (payload: T) => void
  off: (handler: (payload: T) => void) => void
  hasHandlers: () => boolean
}

export function createEventHook<T>(): EventHook<T> {
  const handlers = shallowReactive(new Set<(payload: T) => void>())

  function on(handler: (payload: T) => void): () => void {
    handlers.add(handler)
    const off = () => handlers.delete(handler)
    if (getCurrentScope()) {
      onScopeDispose(off)
    }
    return off
  }

  function off(handler: (payload: T) => void): void {
    handlers.delete(handler)
  }

  function trigger(payload: T): void {
    for (const handler of handlers) {
      handler(payload)
    }
  }

  function hasHandlers(): boolean {
    return handlers.size > 0
  }

  return {
    on,
    trigger,
    off,
    hasHandlers,
  }
}
