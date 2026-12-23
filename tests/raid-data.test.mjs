import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'raid-combat.json'), 'utf8'))
const source = JSON.parse(fs.readFileSync(path.join(root, 'data', 'cn', 'raids.min.json'), 'utf8'))
const sourceEnemies = JSON.parse(fs.readFileSync(path.join(root, 'data', 'cn', 'enemies.min.json'), 'utf8')).Enemies

test('raid snapshot covers each source raid and difficulty', () => {
  assert.equal(data.bosses.length, source.Raid.length)

  for (const raid of source.Raid) {
    const actual = data.bosses.find(boss => boss.devName === raid.DevName)
    assert.ok(actual, `Missing raid ${raid.DevName}`)
    assert.equal(actual.name, raid.Name)
    assert.equal(actual.difficulties.length, raid.EnemyList.length)
    assert.equal(actual.maxDifficulty, Math.max(...raid.MaxDifficulty))

    for (const [level, difficulty] of actual.difficulties.entries()) {
      assert.deepEqual(
        difficulty.skillIds,
        raid.RaidSkillList[level],
        `${raid.DevName} difficulty ${level} skill list differs`,
      )
      const expectedBosses = raid.EnemyList[level].filter(id => sourceEnemies[id]?.Rank === 'Boss')
      assert.deepEqual(
        difficulty.units.map(unit => unit.id),
        expectedBosses,
        `${raid.DevName} difficulty ${level} boss list differs`,
      )
      for (const unit of difficulty.units) {
        assert.ok(unit.maxHp > 0, `Missing HP for ${unit.devName}`)
        assert.ok(unit.attackPower >= 0, `Missing attack for ${unit.devName}`)
        assert.ok(unit.defensePower >= 0, `Missing defense for ${unit.devName}`)
      }
    }
  }
})

test('all referenced raid skills and icons resolve', () => {
  const referenced = new Set(data.bosses.flatMap(boss =>
    boss.difficulties.flatMap(difficulty => difficulty.skillIds),
  ))

  for (const id of referenced) {
    const skill = data.skills[id]
    assert.ok(skill?.name, `Missing skill name for ${id}`)
    assert.ok(skill.description, `Missing skill description for ${id}`)
    assert.ok(skill.icon, `Missing skill icon mapping for ${id}`)
    assert.ok(
      fs.existsSync(path.join(root, 'images', 'skill', 'raid', `${skill.icon}.webp`)),
      `Missing skill image ${skill.icon}`,
    )
  }
})

test('snapshot contains no event schedule or recommendation payload', () => {
  assert.deepEqual(Object.keys(data).sort(), [
    'bosses',
    'skills',
    'source',
    'sourceBuildAt',
    'sourceUrl',
    'verifiedAt',
  ])
  assert.equal(data.source, 'SchaleDB CN game data')
})
