export type GridsterRenderTarget = 'window' | 'document' | Element

export type GridsterDomRenderer = {
  setStyle: (el: Element, name: string, value: string | number | null) => void
  addClass: (el: Element, cls: string) => void
  removeClass: (el: Element, cls: string) => void
  listen: (target: GridsterRenderTarget, eventName: string, callback: (event: Event) => void) => () => void
}

export const domRenderer: GridsterDomRenderer = {
  setStyle(el, name, value) {
    if (value === null || value === '') {
      ;(el as HTMLElement).style.removeProperty(name)
    }
    else {
      ;(el as HTMLElement).style.setProperty(name, String(value))
    }
  },
  addClass(el, cls) {
    el.classList.add(cls)
  },
  removeClass(el, cls) {
    el.classList.remove(cls)
  },
  listen(target, eventName, callback) {
    const realTarget: Element | Window | Document
      = target === 'window' ? window : target === 'document' ? document : target
    const handler = callback as EventListener
    realTarget.addEventListener(eventName, handler)
    return () => realTarget.removeEventListener(eventName, handler)
  },
}
