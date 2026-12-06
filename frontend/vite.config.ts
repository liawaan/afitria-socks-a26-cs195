import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { UserConfig } from 'vite'

/**
 * Vitest 2 ships config types pinned to Vite 5, while this app runs Vite 8.
 * The `test` block is typed locally so `tsc -b` stays green without importing
 * the mismatched type package. Vitest reads the same object at runtime.
 */
type VitestConfig = UserConfig & {
  test: {
    environment: string
    globals: boolean
    setupFiles: string[]
  }
}

const config: VitestConfig = {
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
}

export default defineConfig(config)
