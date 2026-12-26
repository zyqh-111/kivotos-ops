import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const inputPath = path.join(root, 'arona-raid-data', 'exports', 'arona-raid-lineups.json')
const outputPath = path.join(root, 'data', 'raid-recommendations.json')
const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'))
const existing = JSON.parse(fs.readFileSync(outputPath, 'utf8'))

const devNameByChineseName = {
  '比纳': 'Binah',
  '切赛德': 'Chesed',
  '白&黑': 'Shirokuro',
  '希罗尼穆斯': 'Hieronymus',
  '回转 FX Mk.0': 'KaitenFxMk0',
  '佩洛洛斯拉': 'Perorozilla',
  '霍德': 'HOD',
  '格兹': 'Goz',
  '格里高利': 'EN0005',
  '气垫船': 'RaidHoverCraft',
  '黑影': 'EN0006',
  '格武拉': 'EN0010',
  '耶索德': 'EN0013',
  '油桶蟹': 'EN0022',
  '悪夢急行': 'EN0023',
}

const regionByServer = new Map([
  ['官服', 'cn'],
  ['日服', 'jp'],
  ['港澳台服', 'tw'],
  ['韩服', 'kr'],
])
const servers = input.raidUsage.servers.filter(item => regionByServer.has(item.server))
if (!servers.some(item => item.server === '官服')) throw new Error('arona 导出中没有官服数据')
if (servers.length !== regionByServer.size) {
  const missing = [...regionByServer.keys()].filter(name => !servers.some(item => item.server === name))
  throw new Error(`arona 导出中缺少服务器数据：${missing.join('、')}`)
}

const recommendations = servers.flatMap(server => {
  const region = regionByServer.get(server.server)
  return server.bosses.map(boss => ({
    raidDevName: devNameByChineseName[boss.boss] ?? boss.boss,
    region,
    season: `S${boss.seasonNo}`,
    matchType: 'same_boss',
    terrain: boss.terrainLabel,
    rankRange: `Top ${boss.topN.toLocaleString('en-US')}`,
    sampleSize: boss.topPlayers,
    students: boss.students.slice(0, 26).map(student => ({
      studentId: student.id,
      name: student.name,
      usageRate: student.usageRate / 100,
      appearances: student.uses,
      selfUses: student.selfUses,
      borrowUses: student.borrowUses,
      byDifficulty: student.byDifficulty,
      sourceId: 'arona-raid-export',
    })),
    lineups: boss.teams.slice(0, 10).map((team, index) => ({
      rank: index + 1,
      count: team.count,
      rate: team.rate / 100,
      members: team.team.map(studentId => ({
        studentId,
        name: boss.students.find(student => student.id === studentId)?.name,
        assist: false,
      })),
    })),
  }))
})

const seasons = servers.flatMap(server => {
  const region = regionByServer.get(server.server)
  return server.bosses.map(boss => ({
    id: `${region}:S${boss.seasonNo}:${devNameByChineseName[boss.boss] ?? boss.boss}`,
    raidDevName: devNameByChineseName[boss.boss] ?? boss.boss,
    region,
    season: `S${boss.seasonNo}`,
    rankRange: `Top ${boss.topN.toLocaleString('en-US')}`,
    sampleSize: boss.topPlayers,
    sourceIds: ['arona-raid-export'],
  }))
})

const regions = new Map(existing.policy.regions.map(region => [region.id, region]))
regions.set('tw', { id: 'tw', label: '港澳台服' })
regions.set('kr', { id: 'kr', label: '韩服' })
const snapshot = {
  ...existing,
  policy: {
    ...existing.policy,
    regions: [...regions.values()],
  },
  generatedAt: input.exportedAt,
  status: 'ready',
  fallback: { used: false, generatedAt: null, reason: null },
  sources: existing.sources.map(source => source.id === 'arona-icu'
    ? { ...source, regions: ['cn', 'jp', 'tw', 'kr'], access: 'imported_snapshot', weight: 1, note: '由 arona.icu 各服务器页面导出快照生成' }
    : source),
  seasons,
  recommendations,
}
fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Imported ${recommendations.length} Boss recommendations from arona export`)
