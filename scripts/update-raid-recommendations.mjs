import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputPath = path.join(root, 'data', 'raid-recommendations.json')
const existing = JSON.parse(fs.readFileSync(outputPath, 'utf8'))
const generatedAt = new Date().toISOString()
const args = new Map(process.argv.slice(2).map(value => {
  const [key, ...rest] = value.replace(/^--/, '').split('=')
  return [key, rest.join('=') || true]
}))

const season = args.get('season')
const raidDevName = args.get('raid')
const region = args.get('region') || 'jp'
const targetRank = existing.policy.targetRank

function csvRows(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i += 1
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field.replace(/\r$/, ''))
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ''))
    rows.push(row)
  }
  return rows
}

async function buildStudentRecommendations() {
  if (!season || !raidDevName) return null
  if (region !== 'jp') throw new Error('RaidRank CSV adapter currently supports only --region=jp')

  const url = `https://storage.googleapis.com/info.herdatasam.me/BlueArchiveJP/RaidRankData/${season}/TeamDataDetail_Original.csv`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`)
  const rows = csvRows(await response.text())
  const header = rows.shift() ?? []
  const rankIndex = header.indexOf('Rank')
  if (rankIndex < 0) throw new Error('RaidRank CSV is missing Rank column')

  const stats = new Map()
  let sampleSize = 0
  for (const row of rows) {
    const rank = Number(row[rankIndex])
    if (!Number.isFinite(rank) || rank > targetRank) continue
    sampleSize += 1
    for (let offset = 4; offset < row.length; offset += 10) {
      const studentId = Number(row[offset + 1])
      if (!Number.isFinite(studentId) || studentId <= 0) continue
      const isAssist = row[offset + 8] === 'True'
      const current = stats.get(studentId) ?? { studentId, appearances: 0, assists: 0 }
      current.appearances += 1
      if (isAssist) current.assists += 1
      stats.set(studentId, current)
    }
  }

  const students = [...stats.values()]
    .map(student => ({
      ...student,
      usageRate: sampleSize ? student.appearances / sampleSize : 0,
      assistRate: sampleSize ? student.assists / sampleSize : 0,
      sampleSize,
      sourceId: 'raidrank-csv',
    }))
    .sort((a, b) => b.usageRate - a.usageRate || b.appearances - a.appearances)
    .slice(0, existing.policy.studentBuckets.core + existing.policy.studentBuckets.common + existing.policy.studentBuckets.special)

  return {
    id: `${region}:${season}:${raidDevName}`,
    raidDevName,
    region,
    season,
    rankRange: `Top ${targetRank}`,
    sampleSize,
    sourceIds: ['raidrank-csv'],
    students,
  }
}

const recommendation = await buildStudentRecommendations()
const snapshot = {
  ...existing,
  generatedAt,
  status: recommendation ? 'ready' : 'unavailable',
  fallback: {
    used: false,
    generatedAt: null,
    reason: recommendation ? null : '榜单来源尚未生成可验证的静态快照',
  },
  seasons: recommendation ? [{
    id: recommendation.id,
    raidDevName: recommendation.raidDevName,
    region: recommendation.region,
    season: recommendation.season,
    rankRange: recommendation.rankRange,
    sampleSize: recommendation.sampleSize,
    sourceIds: recommendation.sourceIds,
  }] : [],
  recommendations: recommendation ? [{
    raidDevName: recommendation.raidDevName,
    region: recommendation.region,
    season: recommendation.season,
    students: recommendation.students,
  }] : [],
}

fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Wrote recommendation snapshot metadata to ${path.relative(root, outputPath)}`)
