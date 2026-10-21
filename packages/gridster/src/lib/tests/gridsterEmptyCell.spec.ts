import type { Gridster } from '../composables/store/createGridster'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  el.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 500,
    bottom: 500,
    width: 500,
    height: 500,
    toJSON: () => ({}),
  })
  const gridster = createGridsterStore(
    {
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
      ...options,
    },
    el,
  )
  gridster.curColWidth = 100
  gridster.curRowHeight = 50
  gridster.columns = 10
  gridster.rows = 10
  return gridster
}

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridsterItem({
    item,
    gridster,
    el,
  })
}

function watchCleanupLog(cleanups: string[]): void {
  vi.spyOn(window, 'removeEventListener').mockImplementation((eventName: string) => {
    cleanups.push(`window:${eventName}`)
  })
  vi.spyOn(document, 'removeEventListener').mockImplementation((eventName: string) => {
    cleanups.push(`document:${eventName}`)
  })
  vi.spyOn(HTMLElement.prototype, 'removeEventListener').mockImplementation((eventName: string) => {
    cleanups.push(`element:${eventName}`)
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('gridsterEmptyCell service', () => {
  it('creates a default item from mouse coordinates', () => {
    const gridster = createGridster()
    const event = new MouseEvent('click', { clientX: 110, clientY: 60 })

    const item = gridster.modules.emptyCell.getValidItemFromEvent(event)

    expect(item).toMatchObject({ x: 1, y: 1, cols: 1, rows: 1 })
  })

  it('limits drag-created item dimensions', () => {
    const gridster = createGridster({
      emptyCellDragMaxCols: 2,
      emptyCellDragMaxRows: 3,
    })
    const event = new MouseEvent('mousemove', { clientX: 410, clientY: 260 })

    const item = gridster.modules.emptyCell.getValidItemFromEvent(event, { x: 0, y: 0, cols: 1, rows: 1 })

    expect(item).toMatchObject({ x: 0, y: 0, cols: 2, rows: 3 })
  })

  it('keeps reverse drag origin inside max empty-cell dimensions', () => {
    const gridster = createGridster({
      emptyCellDragMaxCols: 2,
      emptyCellDragMaxRows: 2,
    })
    gridster.movingItem = { x: 4, y: 3, cols: 2, rows: 2 }
    const event = new MouseEvent('mousemove', { clientX: 50, clientY: 20 })

    const item = gridster.modules.emptyCell.getValidItemFromEvent(event, { x: 5, y: 4, cols: 1, rows: 1 })

    expect(item).toMatchObject({ x: 4, y: 3, cols: 2, rows: 2 })
  })

  it('rejects occupied empty-cell targets unless occupied drop is enabled', () => {
    const blockedGridster = createGridster({ enableOccupiedCellDrop: false })
    const existing = createItem(blockedGridster, { x: 1, y: 1, cols: 1, rows: 1 })
    blockedGridster.runtime.grid = [existing]
    const event = new MouseEvent('drop', { clientX: 110, clientY: 60 })

    expect(blockedGridster.modules.emptyCell.getValidItemFromEvent(event)).toBeUndefined()

    const allowedGridster = createGridster({ enableOccupiedCellDrop: true })
    const allowedExisting = createItem(allowedGridster, { x: 1, y: 1, cols: 1, rows: 1 })
    allowedGridster.runtime.grid = [allowedExisting]

    expect(allowedGridster.modules.emptyCell.getValidItemFromEvent(event)).toMatchObject({ x: 1, y: 1, cols: 1, rows: 1 })
  })

  it('updates HTML5 drop preview effect for valid and occupied targets', () => {
    const gridster = createGridster({ enableOccupiedCellDrop: false })
    gridster.runtime.grid = [createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1 })]
    const previewStyle = vi.spyOn(gridster, 'previewStyle')
    const validTransfer = { dropEffect: 'none' }
    const occupiedTransfer = { dropEffect: 'move' }

    gridster.modules.emptyCell.emptyCellDragOver({
      clientX: 310,
      clientY: 60,
      dataTransfer: validTransfer,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    } as unknown as DragEvent)

    expect(validTransfer.dropEffect).toBe('move')
    expect(gridster.movingItem).toMatchObject({ x: 3, y: 1, cols: 1, rows: 1 })

    gridster.modules.emptyCell.emptyCellDragOver({
      clientX: 110,
      clientY: 60,
      dataTransfer: occupiedTransfer,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    } as unknown as DragEvent)

    expect(occupiedTransfer.dropEffect).toBe('none')
    expect(gridster.movingItem).toBeNull()
    expect(previewStyle).toHaveBeenCalledTimes(2)
  })

  it('notifies Vue adapter after empty-cell callbacks', () => {
    const emptyCellClickCallback = vi.fn()
    const gridster = createGridster({
      emptyCellClickCallback,
      enableEmptyCellClick: true,
    })
    let changes = 0
    gridster.runtime.onGridChange = () => {
      changes++
    }

    gridster.modules.emptyCell.emptyCellClickCb(new MouseEvent('click', { clientX: 110, clientY: 60 }))

    expect(emptyCellClickCallback).toHaveBeenCalledWith(
      expect.any(MouseEvent),
      expect.objectContaining({ x: 1, y: 1, cols: 1, rows: 1 }),
    )
    expect(changes).toBe(1)
  })

  it('removes static listeners when empty-cell options are disabled', () => {
    const cleanups: string[] = []
    const el = document.createElement('div')
    document.body.appendChild(el)
    const options = {
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
      enableEmptyCellClick: true,
      enableEmptyCellContextMenu: true,
      enableEmptyCellDrop: true,
      enableEmptyCellDrag: true,
      emptyCellClickCallback: vi.fn(),
      emptyCellContextMenuCallback: vi.fn(),
      emptyCellDropCallback: vi.fn(),
      emptyCellDragCallback: vi.fn(),
    }
    watchCleanupLog(cleanups)
    const gridster = createGridsterStore(() => options, el)

    gridster.modules.emptyCell.updateOptions()

    options.enableEmptyCellClick = false
    options.enableEmptyCellContextMenu = false
    options.enableEmptyCellDrop = false
    options.enableEmptyCellDrag = false
    gridster.config.refreshOptions()
    gridster.modules.emptyCell.updateOptions()

    expect(cleanups).toEqual(expect.arrayContaining([
      'element:click',
      'element:touchend',
      'element:contextmenu',
      'element:drop',
      'element:dragover',
      'document:dragend',
      'element:mousedown',
      'element:touchstart',
    ]))
    expect(cleanups).toHaveLength(8)
  })

  it('fires context-menu and external-drop callbacks with valid empty-cell items', () => {
    const emptyCellContextMenuCallback = vi.fn()
    const emptyCellDropCallback = vi.fn()
    const gridster = createGridster({
      enableEmptyCellContextMenu: true,
      enableEmptyCellDrop: true,
      emptyCellContextMenuCallback,
      emptyCellDropCallback,
    })
    let changes = 0
    gridster.runtime.onGridChange = () => {
      changes++
    }
    const contextMenu = new MouseEvent('contextmenu', { clientX: 110, clientY: 60 })
    const preventDefault = vi.spyOn(contextMenu, 'preventDefault')
    const stopPropagation = vi.spyOn(contextMenu, 'stopPropagation')

    gridster.modules.emptyCell.emptyCellContextMenuCb(contextMenu)
    gridster.modules.emptyCell.emptyCellDragDrop(new MouseEvent('drop', { clientX: 210, clientY: 110 }) as DragEvent)

    expect(preventDefault).toHaveBeenCalled()
    expect(stopPropagation).toHaveBeenCalled()
    expect(emptyCellContextMenuCallback).toHaveBeenCalledWith(
      contextMenu,
      expect.objectContaining({ x: 1, y: 1, cols: 1, rows: 1 }),
    )
    expect(emptyCellDropCallback).toHaveBeenCalledWith(
      expect.any(MouseEvent),
      expect.objectContaining({ x: 2, y: 2, cols: 1, rows: 1 }),
    )
    expect(changes).toBe(2)
  })

  it('drags over empty cells and commits the dragged area on mouseup', () => {
    vi.useFakeTimers()
    const emptyCellDragCallback = vi.fn()
    const gridster = createGridster({
      enableEmptyCellDrag: true,
      emptyCellDragCallback,
      emptyCellDragMaxCols: 3,
      emptyCellDragMaxRows: 3,
    })
    const previewStyle = vi.spyOn(gridster, 'previewStyle')
    let changes = 0
    gridster.runtime.onGridChange = () => {
      changes++
    }

    gridster.modules.emptyCell.emptyCellMouseDown(new MouseEvent('mousedown', { clientX: 110, clientY: 60, buttons: 1 }))

    expect(gridster.modules.emptyCell.initialItem).toMatchObject({ x: 1, y: 1, cols: 1, rows: 1 })
    expect(gridster.movingItem).toMatchObject({ x: 1, y: 1, cols: 1, rows: 1 })

    gridster.modules.emptyCell.emptyCellMouseMove(new MouseEvent('mousemove', { clientX: 310, clientY: 160 }))

    expect(gridster.movingItem).toMatchObject({ x: 1, y: 1, cols: 3, rows: 3 })

    gridster.modules.emptyCell.emptyCellMouseUp(new MouseEvent('mouseup', { clientX: 310, clientY: 160 }))

    expect(emptyCellDragCallback).toHaveBeenCalledWith(
      expect.any(MouseEvent),
      expect.objectContaining({ x: 1, y: 1, cols: 3, rows: 3 }),
    )
    expect(changes).toBe(1)

    vi.runOnlyPendingTimers()

    expect(gridster.modules.emptyCell.initialItem).toBeNull()
    expect(gridster.movingItem).toBeNull()
    expect(previewStyle).toHaveBeenCalled()
  })

  it('cleans every static and active empty-cell listener on destroy', () => {
    const cleanups: string[] = []
    const el = document.createElement('div')
    document.body.appendChild(el)
    el.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 500,
      bottom: 500,
      width: 500,
      height: 500,
      toJSON: () => ({}),
    })
    const gridster = createGridsterStore(
      {
        disableWarnings: true,
        maxCols: 10,
        maxRows: 10,
        enableEmptyCellClick: true,
        enableEmptyCellContextMenu: true,
        enableEmptyCellDrop: true,
        enableEmptyCellDrag: true,
        emptyCellClickCallback: vi.fn(),
        emptyCellContextMenuCallback: vi.fn(),
        emptyCellDropCallback: vi.fn(),
        emptyCellDragCallback: vi.fn(),
      },
      el,
    )
    gridster.curColWidth = 100
    gridster.curRowHeight = 50
    gridster.columns = 10
    gridster.rows = 10
    watchCleanupLog(cleanups)
    gridster.modules.emptyCell.updateOptions()
    gridster.modules.emptyCell.emptyCellMouseDown(new MouseEvent('mousedown', { clientX: 310, clientY: 60, buttons: 1 }))

    gridster.modules.emptyCell.destroy()

    expect(cleanups).toEqual(expect.arrayContaining([
      'element:click',
      'element:touchend',
      'element:contextmenu',
      'element:drop',
      'element:dragover',
      'document:dragend',
      'element:mousedown',
      'element:touchstart',
      'window:mousemove',
      'window:touchmove',
      'window:mouseup',
      'window:touchend',
    ]))
    expect(cleanups).toHaveLength(12)
    expect(gridster.movingItem).toBeNull()
  })
})
