import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { watchPausable } from '../composables/shared/watchPausable'

describe('watchPausable', () => {
  it('pauses, resumes, reports state, and stops the wrapped watcher', async () => {
    const value = ref(0)
    const callback = vi.fn()
    const watcher = watchPausable(value, callback)

    expect(watcher.isPaused()).toBe(false)

    value.value = 1
    await nextTick()

    expect(callback).toHaveBeenCalledWith(1, 0, expect.any(Function))

    watcher.pause()
    expect(watcher.isPaused()).toBe(true)
    value.value = 2
    await nextTick()

    expect(callback).toHaveBeenCalledTimes(1)

    watcher.resume()
    expect(watcher.isPaused()).toBe(false)
    await nextTick()

    expect(callback).toHaveBeenCalledTimes(2)
    expect(callback).toHaveBeenLastCalledWith(2, 1, expect.any(Function))

    value.value = 3
    await nextTick()

    expect(callback).toHaveBeenCalledTimes(3)
    expect(callback).toHaveBeenLastCalledWith(3, 2, expect.any(Function))

    watcher.stop()
    value.value = 4
    await nextTick()

    expect(callback).toHaveBeenCalledTimes(3)
  })
})
