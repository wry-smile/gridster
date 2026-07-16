import type { WatchCallback, WatchHandle, WatchOptions, WatchSource } from 'vue'
import { watch } from 'vue'

export interface WatchPausableReturn {
  stop: WatchHandle
  pause: () => void
  resume: () => void
  isPaused: () => boolean
}

export function watchPausable<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T>,
  options?: WatchOptions,
): WatchPausableReturn {
  let paused = false

  const stop = watch(
    source,
    (...args) => {
      if (!paused) {
        callback(...args)
      }
    },
    options,
  )

  function pause(): void {
    paused = true
  }

  function resume(): void {
    paused = false
  }

  function isPaused(): boolean {
    return paused
  }

  return {
    stop,
    pause,
    resume,
    isPaused,
  }
}
