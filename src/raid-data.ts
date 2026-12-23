import combatData from '../data/raid-combat.json'

export type RaidCombatData = typeof combatData
export type RaidBossData = RaidCombatData['bosses'][number]
export type RaidSkillData = RaidCombatData['skills'][keyof RaidCombatData['skills']]
export type RaidUnitData = RaidBossData['difficulties'][number]['units'][number]

export const raidCombat = combatData
export const raidSkills = combatData.skills as Record<string, RaidSkillData>

const armorNames: Record<string, string> = {
  LightArmor: '轻装甲',
  HeavyArmor: '重装甲',
  Unarmed: '特殊装甲',
  ElasticArmor: '弹力装甲',
  CompositeArmor: '复合装甲',
}

const attackNames: Record<string, string> = {
  Normal: '普通',
  Explosion: '爆发',
  Pierce: '贯穿',
  Mystic: '神秘',
  Sonic: '振动',
  Chemical: '分解',
}

const effectNames: Record<string, string> = {
  ATK: '攻击力',
  DEF: '防御力',
  HIT: '命中值',
  Dodge: '闪避值',
  Stability: '稳定率',
  HealEffectiveness: '治愈力',
  HealPower: '治愈力',
  CostRegen: 'Cost回复量',
  CostChange: 'Cost值',
  CriticalChance: '暴击率',
  CriticalDamage: '暴击伤害',
  CriticalDamageRateResist: '暴击伤害抵抗',
  DamagedRatio: '承受伤害量',
  DamageRatio: '造成伤害量',
  Immortal: '不死',
  Stunned: '眩晕',
  Frozen: '冻结',
  Confusion: '混乱',
  Shield: '护盾',
  MAXHP: '最大生命值',
  MoveSpeed: '移动速度',
  AttackSpeed: '攻击速度',
}

export function armorName(type: string) {
  return armorNames[type] ?? type
}

export function armorIndex(type: string) {
  return ['LightArmor', 'HeavyArmor', 'Unarmed', 'ElasticArmor', 'CompositeArmor'].indexOf(type)
}

export function attackName(type: string) {
  return attackNames[type] ?? type
}

export function skillDescription(description: string) {
  return description
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<([bdcs]):([^>=' ]+)(?:='([^']*)')?>/g, (_, _kind: string, key: string, label?: string) =>
      label || effectNames[key] || key,
    )
    .replace(/<\?\d+>/g, '【具体参数未提供】')
    .replace(/<\/?(?:b|i|up)>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
}
