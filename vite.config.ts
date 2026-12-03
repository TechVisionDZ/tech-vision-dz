import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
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
