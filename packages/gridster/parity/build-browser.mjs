import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import './browser-specs.mjs'

const root = resolve('../../reference/angular-gridster2')
const dest = resolve('parity/generated')
const shell = resolve(dest, 'shell')
function compile(cwd, name) {
  execFileSync(
    resolve(root, 'node_modules/.bin/ng'),
    [
      'build',
      'gridster-app',
      '--configuration=development',
      '--progress=false',
      '--output-path',
      resolve(dest, name),
    ],
    { cwd, stdio: 'inherit', env: { ...process.env, NG_BUILD_MAX_WORKERS: '2' } },
  )
  // Avoid a remote stylesheet blocking page load in offline browser runs.
  const html = resolve(dest, name, 'browser/index.html')
  writeFileSync(
    html,
    readFileSync(html, 'utf8').replace(/<link [^>]*fonts\.googleapis\.com[^>]*>/g, ''),
  )
}
if (!process.argv.includes('--vue-only')) compile(root, 'angular')
mkdirSync(shell, { recursive: true })
for (const file of [
  'angular.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'package.json',
  'src',
  'projects/angular-gridster2/src',
])
  cpSync(resolve(root, file), resolve(shell, file), { recursive: true })
if (!existsSync(resolve(shell, 'node_modules')))
  symlinkSync(resolve(root, 'node_modules'), resolve(shell, 'node_modules'), 'dir')

function patch(path, fn) {
  const file = resolve(shell, 'src', path)
  writeFileSync(file, fn(readFileSync(file, 'utf8')))
}
const wb = 'app/sections/workbench/workbench.'
// The Vue inspector has no algorithm selector. Keep Angular's own demo intact.
patch(`${wb}options.ts`, (text) => {
  const result = text.replace(/      \{\n        path: 'newPush',[\s\S]*?\n      \},\n/, '')
  if (result === text) throw Error('Expected the upstream newPush switch')
  return result
})
patch(`${wb}ts`, (text) =>
  text
    .replace(
      "import { NgTemplateOutlet } from '@angular/common';",
      "import { ElementRef, Input } from '@angular/core';",
    )
    .replace(
      'Gridster, GridsterConfig, GridsterConfigService, GridsterItem,',
      'GridsterConfig, GridsterConfigService,',
    )
    .replace('[Gridster, GridsterItem, NgTemplateOutlet]', '[VueHost]')
    .replace('viewChildren(Gridster)', 'viewChildren(VueHost)')
    .replace(
      'type Values =',
      `
@Component({ selector: 'vue-host', template: '', host: { style: 'display:contents' } })
export class VueHost {
  @Input() options: any;
  @Input() items: any[];
  @Input() owner: any;
  private el = inject(ElementRef).nativeElement;
  private instance: any;
  get api() { return this.instance.api; }
  ngOnChanges() {
    this.instance ??= (window as any).mountVueGrid(this.el, this.owner);
    this.instance.update(this.options, this.items);
  }
  ngOnDestroy() { this.instance.destroy(); }
}

type Values =`,
    ),
)
patch(`${wb}html`, (text) =>
  text
    .replace(
      /<gridster \[options\]="(first|second)Options\(\)">[\s\S]*?<\/gridster>/g,
      '<vue-host [owner]="this" [options]="$1Options()" [items]="$1()" />',
    )
    .replace(/<ng-template #cutout[\s\S]*?<\/ng-template>/, ''),
)
patch(`${wb}css`, (text) =>
  text.replace(/(?<![.\w-])gridster(?=(?:-item|-preview)?[. :{,])/g, '.gridster'),
)
compile(shell, 'vue')
const outDir = resolve(dest, 'vue/browser')
async function bundleHost() {
  await build({
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    configFile: false,
    plugins: [vue()],
    build: {
      outDir,
      emptyOutDir: false,
      lib: {
        entry: resolve('parity/browser-host.ts'),
        name: 'Parity',
        formats: ['iife'],
        fileName: () => 'grid.js',
        cssFileName: 'grid',
      },
    },
  })
  const html = resolve(outDir, 'index.html')
  writeFileSync(
    html,
    readFileSync(html, 'utf8').replace(
      '</head>',
      '<link rel="stylesheet" href="grid.css"><script src="grid.js"></script></head>',
    ),
  )
}
bundleHost()
