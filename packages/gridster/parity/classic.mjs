import { appendFileSync, cpSync } from 'node:fs'

// Reproduce a desktop where the scrollbar takes layout space, even on overlay-only macOS.
for (const target of ['angular', 'vue']) {
  const dir = `parity/generated/${target}`
  cpSync(`${dir}/browser`, `${dir}/classic`, { recursive: true })
  appendFileSync(
    `${dir}/classic/styles.css`,
    '\n::-webkit-scrollbar { width: 15px; height: 15px; }\n',
  )
}
