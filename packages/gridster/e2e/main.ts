/*
 * Minimal Vite entry point for Playwright e2e tests.
 *
 * Why a dedicated host instead of reusing playground/src/App.vue?
 *   - Playground views ship fixed demo layouts (10+ items, demo buttons).
 *     We need e2e to drive a known, controllable 2-4 item layout per scenario.
 *   - Race regression (destroy-during-setTimeout) needs to swap the entire
 *     <Gridster> off the DOM mid-drag — easier in a dedicated page.
 *
 * The host reads `?scenario=...` from window.location.search and picks a
 * <Gridster> + <GridsterItem> composition to mount. Playwright spec files
 * navigate to `http://localhost:5175/?scenario=swap` etc.
 */
import { createApp, h } from 'vue'
import App from './test-host.vue'
import '@wry-smile/gridster/styles.css'

createApp(App).mount('#app')