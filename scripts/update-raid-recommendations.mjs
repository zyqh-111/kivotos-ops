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
const aronaToken = process.env.ARONA_TOKEN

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
  const cells = (await response.text()).split(',')
  const normalized = cells.map(value => value.replace(/\\n/g, '').trim())
  const header = normalized.slice(0, 46)
  const rows = []
  const firstRecord = normalized.findIndex((value, index) => index >= 46 && value === '1')
  if (firstRecord >= 0) rows.push(normalized.slice(firstRecord, firstRecord + header.length))
  const rankIndex = header.indexOf('Rank')
  if (rankIndex < 0) throw new Error('RaidRank CSV is missing Rank column')

  const stats = new Map()
  const lineups = []
  let sampleSize = 0
  for (const row of rows) {
    const rank = Number(row[rankIndex])
    if (!Number.isFinite(rank) || rank > targetRank) continue
    sampleSize += 1
    const members = []
    for (let offset = 4; offset < row.length; offset += 7) {
      const studentId = Number(row[offset + 1])
      if (!Number.isFinite(studentId) || studentId <= 0) continue
      const isAssist = row[offset + 6] === 'True'
      const current = stats.get(studentId) ?? { studentId, appearances: 0, assists: 0 }
      current.appearances += 1
      if (isAssist) current.assists += 1
      stats.set(studentId, current)
      members.push({ studentId, assist: isAssist, slot: Number(row[offset + 4]) })
    }
    if (members.length) lineups.push({ rank, members })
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
    lineups: lineups.slice(0, existing.policy.lineupLimit),
  }
}

async function fetchAronaFormation({ server, season }) {
  if (!aronaToken) return { status: 'skipped', reason: '未提供 ARONA_TOKEN' }
  const url = `https://api.arona.icu/raid/role/team_formation/${server}?s=${encodeURIComponent(season)}&n=${targetRank}&v=10`
  const response = await fetch(url, {
    headers: { authorization: aronaToken, 'ba-language': 'zh' },
  })
  if (!response.ok) return { status: 'failed', reason: `HTTP ${response.status}` }
  const payload = await response.json()
  if (payload?.crypt) return { status: 'encrypted', reason: 'arona.icu 返回加密响应，需使用站点 WASM 解密器' }
  return { status: 'ready', data: payload }
}

const recommendation = await buildStudentRecommendations()
const aronaProbe = await fetchAronaFormation({ server: region, season })
const recommendations = recommendation ? [{
  raidDevName: recommendation.raidDevName,
  region: recommendation.region,
  season: recommendation.season,
  matchType: 'same_boss',
  students: recommendation.students,
  lineups: recommendation.lineups,
}] : []
const seasons = recommendation ? [{
  id: recommendation.id,
  raidDevName: recommendation.raidDevName,
  region: recommendation.region,
  season: recommendation.season,
  rankRange: recommendation.rankRange,
  sampleSize: recommendation.sampleSize,
  sourceIds: recommendation.sourceIds,
}] : []
const hasFreshSnapshot = Boolean(recommendation)
const snapshot = {
  ...existing,
  generatedAt,
  status: hasFreshSnapshot ? 'ready' : (existing.recommendations?.length ? 'stale' : 'unavailable'),
  fallback: {
    used: !hasFreshSnapshot && Boolean(existing.recommendations?.length),
    generatedAt: !hasFreshSnapshot && existing.recommendations?.length ? existing.generatedAt : null,
    reason: hasFreshSnapshot ? null : (aronaProbe.reason ?? '榜单来源尚未生成可验证的静态快照'),
  },
  seasons: hasFreshSnapshot ? seasons : existing.seasons,
  recommendations: hasFreshSnapshot ? recommendations : existing.recommendations,
}

fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Wrote recommendation snapshot metadata to ${path.relative(root, outputPath)}`)
