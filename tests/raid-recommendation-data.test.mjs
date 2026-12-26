import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'raid-recommendations.json'), 'utf8'))

test('recommendation snapshot exposes the agreed policy', () => {
  assert.equal(data.schemaVersion, 1)
  assert.equal(data.policy.defaultRegion, 'cn')
  assert.equal(data.policy.targetRank, 20000)
  assert.equal(data.policy.mergeStrategy, 'sample_weighted_same_region')
  assert.equal(data.policy.maxLookbackSeasons, 3)
  assert.deepEqual(data.policy.regions.map(region => region.id), ['cn', 'jp', 'global', 'tw', 'kr'])
})

test('recommendation sources never expose runtime credentials', () => {
  assert.ok(data.sources.length >= 3)
  assert.deepEqual(data.sources.find(source => source.id === 'arona-icu').regions, ['cn', 'jp', 'tw', 'kr'])
  for (const source of data.sources) {
    assert.ok(['build_snapshot', 'imported_snapshot'].includes(source.access))
    assert.equal(typeof source.url, 'string')
    assert.equal(source.url.startsWith('https://'), true)
    assert.equal(Object.keys(source).some(key => /token|key|secret|password/i.test(key)), false)
  }
  assert.ok(data.sources.some(source => source.id === 'raidrank-csv'))
})

test('recommendation snapshot contains generated RaidRank records', () => {
  assert.ok(['ready', 'stale'].includes(data.status))
  assert.ok(data.seasons.length > 0)
  assert.ok(data.recommendations.length > 0)
  assert.ok(data.recommendations[0].students.length > 0)
  assert.deepEqual(
    Object.fromEntries([...new Set(data.recommendations.map(item => item.region))]
      .map(region => [region, data.recommendations.filter(item => item.region === region).length])),
    { cn: 12, jp: 2, tw: 12, kr: 12 },
  )
  if (data.status === 'stale') {
    assert.equal(data.fallback.used, true)
    assert.ok(data.fallback.generatedAt)
    assert.ok(data.fallback.reason)
  }
})
