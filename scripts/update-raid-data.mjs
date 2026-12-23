import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = 'https://schaledb.com/data'
const useLocal = process.argv.includes('--from-local')
const localDir = path.join(root, 'data', 'cn')

async function loadJson(url, localPath) {
  if (useLocal) return JSON.parse(fs.readFileSync(localPath, 'utf8'))

  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`)
  return response.json()
}

const [config, raids, enemyData] = await Promise.all([
  loadJson(`${sourceRoot}/config.min.json`, path.join(root, 'data', 'config.min.json')),
  loadJson(`${sourceRoot}/cn/raids.min.json`, path.join(localDir, 'raids.min.json')),
  loadJson(`${sourceRoot}/cn/enemies.min.json`, path.join(localDir, 'enemies.min.json')),
])

if (!Array.isArray(raids.Raid) || !raids.Raid.length || !enemyData.Enemies) {
  throw new Error('Raid or enemy source data is missing required collections')
}

const enemies = enemyData.Enemies
const referencedSkills = new Set()
const bosses = raids.Raid.map(raid => {
  const difficultyCount = Math.min(raid.EnemyList?.length ?? 0, raid.RaidSkillList?.length ?? 0)
  if (!difficultyCount) throw new Error(`No difficulty data for ${raid.DevName}`)

  const difficulties = Array.from({ length: difficultyCount }, (_, level) => {
    const units = (raid.EnemyList[level] ?? [])
      .map(id => enemies[id])
      .filter(enemy => enemy?.Rank === 'Boss')
      .map(enemy => ({
        id: enemy.Id,
        name: enemy.Name,
        devName: enemy.DevName,
        maxHp: enemy.MaxHP100,
        attackPower: enemy.AttackPower100,
        defensePower: enemy.DefensePower100,
        accuracy: enemy.AccuracyPoint,
        dodge: enemy.DodgePoint,
        critical: enemy.CriticalPoint,
        criticalResist: enemy.CriticalResistPoint,
        groggyGauge: enemy.GroggyGauge,
        phases: enemy.PhaseChange ?? [],
      }))

    if (!units.length) throw new Error(`No boss units for ${raid.DevName} difficulty ${level}`)
    const skillIds = raid.RaidSkillList[level] ?? []
    for (const id of skillIds) {
      if (!raids.RaidSkills?.[id]) throw new Error(`Missing raid skill ${id} for ${raid.DevName}`)
      referencedSkills.add(id)
    }
    return { units, skillIds }
  })

  return {
    id: raid.Id,
    devName: raid.DevName,
    name: raid.Name,
    pathName: raid.PathName,
    armorType: raid.ArmorType,
    subArmorType: raid.SubArmorType ?? null,
    terrains: raid.Terrain ?? [],
    bulletType: raid.BulletType,
    bulletTypeInsane: raid.BulletTypeInsane ?? raid.BulletType,
    maxDifficulty: Math.max(...(raid.MaxDifficulty ?? [0])),
    battleDuration: raid.BattleDuration ?? [],
    difficulties,
  }
})

const skills = Object.fromEntries([...referencedSkills].map(id => {
  const skill = raids.RaidSkills[id]
  return [id, {
    name: skill.Name,
    description: skill.Desc ?? '',
    icon: skill.Icon ?? '',
    cost: skill.ATGCost ?? null,
    type: skill.SkillType ?? '',
  }]
}))

const sourceBuild = Number(config.build)
if (!Number.isFinite(sourceBuild)) throw new Error('Source config is missing its build timestamp')

const output = {
  source: 'SchaleDB CN game data',
  sourceUrl: 'https://schaledb.com/data/cn/',
  sourceBuildAt: new Date(sourceBuild * 1000).toISOString(),
  verifiedAt: new Date().toISOString(),
  bosses,
  skills,
}

const outputPath = path.join(root, 'data', 'raid-combat.json')
fs.writeFileSync(outputPath, `${JSON.stringify(output)}\n`)
console.log(`Wrote ${bosses.length} raids and ${referencedSkills.size} skills to ${path.relative(root, outputPath)}`)
