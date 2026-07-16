export type GridsterEventTarget = Window | Document | Element

export function addEventListener(
  target: GridsterEventTarget,
  eventName: string,
  callback: (event: Event) => void,
): () => void {
  const handler = callback as EventListener
  target.addEventListener(eventName, handler)
  return () => target.removeEventListener(eventName, handler)
}
