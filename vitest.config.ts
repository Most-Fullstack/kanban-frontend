import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// happy-dom is chosen over jsdom for faster cold-start; the store and
// component tests we run do not exercise quirks-mode DOM behaviour, so the
// trade-off is purely a performance win.
export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    globals: false,
  },
})
