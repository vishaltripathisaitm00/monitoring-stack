import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev proxies /api to the FastAPI backend on :8080.
// Production build emits to dist/ (served by any static host or the backend).
export default defineConfig({
  plugins: [react()],
  // relative base so the built app works when mounted under /pf by the backend
  base: './',
  build: {
    sourcemap: true,
  },
  server: {
    port: 5174,
    proxy: { '/api': 'http://localhost:8080' },
  },
})
