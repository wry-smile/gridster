import { createApp, h, nextTick } from 'vue'
import { Gridster, useGridster } from '../src/lib'
// The pre-migration controls default to the older push algorithm.
const planner = { newPush: true }
const items = Array.from({ length: 100 }, (_, id) => ({
  id,
  x: id % 10,
  y: id === 0 ? 0 : 1 + Math.floor(id / 10),
  cols: 1,
  rows: 1,
}))
let grid: ReturnType<typeof useGridster>
let root: HTMLElement
let tile: HTMLElement
Object.assign(window, {
  async initBench() {
    createApp({
      setup() {
        grid = useGridster({
          gridType: 'fit',
          minCols: 10,
          maxCols: 10,
          minRows: 11,
          maxRows: 11,
          margin: 4,
          mobileBreakpoint: 0,
          ...planner,
          draggable: { enabled: true },
          resizable: { enabled: true, handles: { e: true } },
          displayGrid: 'none',
        })
        return () =>
          h(
            Gridster,
            { items, itemKey: 'id', style: { width: '1000px', height: '770px' } },
            { item: () => null },
          )
      },
    }).mount('#app')
    await nextTick()
    root = document.querySelector('.gridster')!
    tile = root.querySelector('.gridster-item')!
    grid.calculateLayout()
    await nextTick()
    if (root.querySelectorAll('.gridster-item').length !== 100) throw Error('Expected 100 tiles')
  },
  async runBench() {
    async function measure(n: number, step: (i: number) => void) {
      const start = performance.now()
      for (let i = 0; i < n; i++) {
        step(i)
        await nextTick()
        tile.getBoundingClientRect()
      }
      return +((performance.now() - start) / n).toFixed(4)
    }
    const unchanged = await measure(40, () => grid.calculateLayout())
    const width = tile.offsetWidth
    const resize = await measure(40, (i) => {
      if (i === 1 && tile.offsetWidth === width) throw Error('No resize')
      root.style.width = i % 2 ? '1000px' : '1100px'
      grid.calculateLayout()
    })
    const start = tile.getBoundingClientRect()
    let handle: HTMLElement | null = null
    function send(type: string, dx: number) {
      const target = type === 'mousedown' ? (handle ?? tile) : document
      target.dispatchEvent(
        new MouseEvent(type, {
          clientX: (handle ? start.right - 2 : start.left + 20) + dx,
          clientY: start.top + 20,
          button: 0,
          buttons: type === 'mouseup' ? 0 : 1,
          bubbles: true,
          cancelable: true,
        }),
      )
    }
    send('mousedown', 0)
    send('mousemove', 15)
    const drag = await measure(160, (i) => {
      if (i === 20 && tile.getBoundingClientRect().left - start.left < 60) throw Error('No drag')
      send('mousemove', Math.abs(40 - ((i + 1) % 80)) * -10 + 400)
    })
    send('mouseup', 0)
    await nextTick()
    if (Math.abs(tile.getBoundingClientRect().left - start.left) > 1)
      throw Error('Drop did not return')
    handle = tile.querySelector<HTMLElement>('.handle-e')
    if (!handle) throw Error('No resize handle')
    send('mousedown', 0)
    const stretch = await measure(160, (i) => {
      if (i === 20 && tile.getBoundingClientRect().width - start.width < 60)
        throw Error('No item resize')
      send('mousemove', 400 - Math.abs(40 - ((i + 1) % 80)) * 10)
    })
    send('mouseup', 0)
    await nextTick()
    if (Math.abs(tile.getBoundingClientRect().width - start.width) > 1)
      throw Error('Resize did not return')
    return { unchanged, resize, drag, stretch }
  },
})
