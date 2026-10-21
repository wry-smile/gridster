import type { WatchCallback, WatchHandle, WatchOptions, WatchSource } from 'vue'
import { watch } from 'vue'

export interface WatchPausableReturn {
  stop: WatchHandle
  pause: () => void
  resume: () => void
  isPaused: () => boolean
}

export interface WatchPausableBehavior {
  flushPendingOnResume?: boolean
}

export function watchPausable<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T>,
  options?: WatchOptions,
  behavior: WatchPausableBehavior = {},
): WatchPausableReturn {
  let paused = false
  const flushPendingOnResume = behavior.flushPendingOnResume ?? true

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
    if (flushPendingOnResume) {
      stop.pause()
    }
  }

  function resume(): void {
    paused = false
    if (flushPendingOnResume) {
      stop.resume()
    }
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
