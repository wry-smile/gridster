import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('gridster styles', () => {
  it('defines theme variables on the gridster root', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/lib/styles.css'), 'utf8')
    const rootRule = styles.match(/\.gridster \{[\s\S]*?\n\}/)?.[0] ?? ''

    expect(rootRule).toContain('--gridster-background: grey')
    expect(rootRule).toContain('--gridster-grid-line-color: white')
    expect(rootRule).toContain('--gridster-item-background: white')
    expect(rootRule).toContain('--gridster-item-transition-duration: 0.3s')
    expect(rootRule).toContain('--gridster-preview-background: rgba(0, 0, 0, 0.15)')
    expect(rootRule).toContain('--gridster-resize-handle-size: 10px')
  })

  it('animates grid line position and size changes', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/lib/styles.css'), 'utf8')
    const gridLineRule = styles.match(/\.gridster \.gridster-column,\n\.gridster \.gridster-row \{[\s\S]*?\n\}/)?.[0] ?? ''

    expect(gridLineRule).toContain('transform var(--gridster-grid-line-transition-duration) var(--gridster-grid-line-transition-timing-function)')
    expect(gridLineRule).toContain('width var(--gridster-grid-line-transition-duration) var(--gridster-grid-line-transition-timing-function)')
    expect(gridLineRule).toContain('height var(--gridster-grid-line-transition-duration) var(--gridster-grid-line-transition-timing-function)')
    expect(gridLineRule).toContain('left var(--gridster-grid-line-transition-duration) var(--gridster-grid-line-transition-timing-function)')
    expect(gridLineRule).toContain('top var(--gridster-grid-line-transition-duration) var(--gridster-grid-line-transition-timing-function)')
  })
})
