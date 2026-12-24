import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputPath = path.join(root, 'data', 'raid-recommendations.json')
const existing = JSON.parse(fs.readFileSync(outputPath, 'utf8'))
const generatedAt = new Date().toISOString()

const snapshot = {
  ...existing,
  generatedAt,
  status: 'unavailable',
  fallback: {
    used: false,
    generatedAt: null,
    reason: '榜单来源尚未生成可验证的静态快照',
  },
  seasons: [],
  recommendations: [],
}

fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Wrote recommendation snapshot metadata to ${path.relative(root, outputPath)}`)
