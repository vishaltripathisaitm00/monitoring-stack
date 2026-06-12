import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  // Pin empty PostCSS so vitest doesn't walk up to an unrelated parent config.
  css: { postcss: { plugins: [] } },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./vitest.setup.js'] },
})
