import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Generate per-student catalogs for both development and production.
const voices = JSON.parse(readFileSync('data/cn/voice.min.json', 'utf8'))
mkdirSync('data/generated-voices', { recursive: true })
for (const [id, groups] of Object.entries(voices)) {
  if (!/^\d+$/.test(id)) throw new Error(`Invalid voice ID: ${id}`)
  writeFileSync(`data/generated-voices/${id}.json`, JSON.stringify(groups))
}

export default defineConfig({
  plugins: [vue()],
  build: {
    // Keep the student image catalog out of JavaScript payloads.
    assetsInlineLimit: path => path.endsWith('.webp') ? false : undefined,
  },
})
