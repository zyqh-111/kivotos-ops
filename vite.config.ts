import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  build: {
    // Keep the student image catalog out of JavaScript payloads.
    assetsInlineLimit: path => path.endsWith('.webp') ? false : undefined,
  },
})
