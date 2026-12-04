import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/node_modules/scheduler/')) {
            return 'vendor-react'
          }
          if (id.includes('/node_modules/react-router') || id.includes('/node_modules/@remix-run/')) {
            return 'vendor-router'
          }
          if (id.includes('/node_modules/@supabase/') || id.includes('/node_modules/supabase')) {
            return 'vendor-supabase'
          }
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    // Node 26 installs an own `localStorage`/`sessionStorage` accessor that
    // resolves to undefined unless `--localstorage-file` is passed. Vitest only
    // copies jsdom globals that the process does not already own, so that dead
    // accessor shadows jsdom's working Storage. Disabling the experimental Web
    // Storage API in the test workers lets jsdom provide the real one.
    execArgv: ['--no-experimental-webstorage'],
  },
})
