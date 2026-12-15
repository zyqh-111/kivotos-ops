export interface Skill {
  Type?: string
  Selection?: string
  Frames?: {AttackReloadDuration?:number}
  FormChange?: Skill
  Name?: string
  Desc?: string
  Icon?: string
  Parameters?: string[][]
  Cost?: number[]
  Range?: number
  Radius?: {Type:string;Width?:number;Height?:number;Radius?:number}[]
  Duration?: number
  ExtraSkills?:Skill[]
  Effects?: { Type?: string; Scale?:number[]; Duration?: number; ApplyFrame?: number; Stat?:string; Value?:number[][]; SummonId?:number; CasterStat?:string; Channel?:number; OverrideSlot?:string; Target?:string[]; StackSame?:number; Restrictions?:{Property:string;Operand:string;Value:string|number|number[]}[] }[]
}
export interface Student {
  Id: number
  Name: string
  PathName: string
  DefaultOrder: number
  School: string
  Club: string
  StarGrade: number
  SquadType: string
  TacticRole: string
  Position: string
  BulletType: string
  ArmorType: string
  WeaponType: string
  Equipment: string[]
  IsLimited: number[]
  Skills: Record<string, Skill>
  Summons:{Id:number;SourceSkill:string;ObstacleMaxHP1?:number;ObstacleMaxHP100?:number}[]
  PotentialMaterial:number
  FavorAlts?: number[]
  FavorStatType: string[]
  FavorStatValue: number[][]
  FavorItemTags: string[]
  FavorItemUniqueTags?: string[]
  MemoryLobby?: number[]
  MomoTalk?: number[][]
  FurnitureInteraction?: number[][][]
  SkillExMaterial?: number[][]
  SkillExMaterialAmount?: number[][]
  SkillMaterialAmount?: number[][]
  SkillMaterial?: number[][]
  Weapon?: { Name: string; Desc: string; StatLevelUpType:string; [key:string]:unknown }
  Gear?: { Name: string; Desc: string; StatType:string[]; StatValue:number[][] }
  [key: string]: unknown
}
export interface Equipment { Category: string; Tier: number; Icon: string; Name: string; Desc: string; MaxLevel: number; StatType:string[]; StatValue:number[][] }
const assets = import.meta.glob<string>(
  ['../images/student/{collection,portrait,icon,lobby}/*.webp', '../images/skill/*.webp', '../images/equipment/icon/*.webp', '../images/gear/full/*.webp', '../images/weapon/*.webp'],
  { eager: true, import: 'default' },
)
export function image(path: string) { return assets[`../images/${path}`] }
export const positions: Record<string, string> = { Front: '前排', Middle: '中排', Back: '后排' }
export const equipmentNames: Record<string, string> = { Hat: '帽子', Gloves: '手套', Shoes: '鞋', Bag: '背包', Badge: '徽章', Hairpin: '发夹', Charm: '护身符', Necklace: '项链', Watch: '手表' }
export const terrainGrades = ['D', 'C', 'B', 'A', 'S', 'SS']
export const typeColors: Record<string, string> = { Explosion: '#cc3046', Pierce: '#a57500', Mystic: '#1679bb', Sonic: '#9557bf', Chemical: '#258454', CompositeArmor: '#258454', LightArmor: '#cc3046', HeavyArmor: '#a57500', Unarmed: '#1679bb', ElasticArmor: '#9557bf' }
const effectPrefixes: Record<string, string> = { b: 'Buff', d: 'Debuff', c: 'CC', s: 'Special' }
export function skillText(skill: Skill, level: number, localization: Record<string, Record<string, string>>) {
  return (skill.Desc ?? '').replace(/<\?(\d+)>/g, (_, index) => skill.Parameters?.[Number(index) - 1]?.[level - 1] ?? '—')
    .replace(/<([bdcs]):([^>]+)>/g, (_, kind, raw) => {
      const [key, custom] = raw.split('=')
      return custom?.replace(/^['"]|['"]$/g, '') ??
        localization.BuffName?.[`${effectPrefixes[kind]}_${key}`] ??
        localization.Stat?.[key] ?? key
    })
    .replace(/<[^>]*>/g, '')
}
