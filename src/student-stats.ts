import type { Student, Equipment } from './student-data'
import config from '../data/config.min.json' with { type: 'json' }

export const caps = config.Regions[0]
const limits: Record<string,{Min:number; Max:number; RatioMin:number; RatioMax:number}> = config.StatLimit.Student
const starBonuses: Record<string,number[]> = {
  AttackPower:[0,1000,1200,1400,1700],
  MaxHP:[0,500,700,900,1400],
  HealPower:[0,750,1000,1200,1500],
}
const potentialRates = { AttackPower:5300, MaxHP:3500, HealPower:4450 }
const clamp = (n:number, min:number, max:number) => Math.min(max,Math.max(min,n))
const four = (n:number) => Number(n.toFixed(4))
export type Bonus = {source:string;stat:string;amount:number}
export function bonusText(stat:string,amount:number) {
  const [key,kind]=stat.split('_')
  const sign=amount>0?'+':''
  if(kind==='Coefficient') return `${sign}${amount/100}%`
  if(key.endsWith('Rate')||key.startsWith('Extend')||key==='AttackSpeed'||/^(?:Ex)?Damage[d]?Ratio2?$/.test(key)||key==='ChillDamagedIncrease')
    return `${sign}${amount/100} 个百分点`
  return sign+amount.toLocaleString('zh-CN')
}
export const supportRates:Record<string,number>={MaxHP:.1,AttackPower:.1,DefensePower:.05,HealPower:.05}
export function derived(defense:number,stability:number,rate:number,critical:number,resistance:number) {
  const net=Math.max(0,critical-resistance)
  return {
    reduction:1-10000000/(Math.max(0,defense)*6000+10000000),
    minimum:clamp(stability/(stability+1000)+rate/10000,0,1),
    chance:1-4000000/(net*6000+4000000),
  }
}
export function gearRequirement(tier:number,bond:number) {
  return tier && bond<caps.GearBondReq[tier-1] ? caps.GearBondReq[tier-1] : 0
}

export function selectStars(star:number, rank=0) {
  return {star:rank ? 5 : star,weaponRank:rank,weaponLevel:rank ? (rank+2)*10 : 1}
}

export function preset(s:Student, max:boolean):Record<string,number> {
  const result:Record<string,number> = {
    studentLevel:max?caps.StudentMaxLevel:1, star:max?5:s.StarGrade,
    weaponRank:max?4:0, weaponLevel:max?caps.WeaponMaxLevel:1,
    favorite:max && s.Gear?.Name ? 2:0, passive:1, [`skill:${s.Skills.Passive.Name}`]:10,
  }
  for(const id of [s.Id,...s.FavorAlts??[]]) result[`bond:${id}`]=max?caps.BondMaxLevel:1
  for(let i=0;i<3;i++) {
    result[`gear:${i}`]=max?caps.EquipmentMaxLevel[i]:0
    result[`potential:${i}`]=max?caps.PotentialMax:0
  }
  return result
}

// Schale DB rounds the growth fraction before interpolation and the result before star bonuses.
export function growth(from:number, to:number, level:number, max=100, curve='Standard') {
  const fraction = (level-1)/(max-1)
  const scale = curve==='LateBloom' ? 15000 : curve==='Premature' ? 5000 : 0
  const ratio = scale ? Math.round(fraction*scale)/scale : four(fraction)
  return Math.round(four(from+(to-from)*ratio))
}

export function calculateStats(s:Student, alts:Student[], equipment:Equipment[], build:Record<string,number>, battle:Bonus[] = []) {
  function read(key:string, initial:number, min:number, max:number) {
    return clamp(Number.isInteger(build[key]) ? build[key] : initial,min,max)
  }
  const level = read('studentLevel',1,1,caps.StudentMaxLevel)
  const star = read('star',s.StarGrade,s.StarGrade,5)
  const rank = star===5 ? read('weaponRank',0,0,caps.WeaponMaxLevel/10-2) : 0
  const terrain:Record<string,number> = {}
  for(const key of ['Street','Outdoor','Indoor']) {
    terrain[key]=Number(s[key+'BattleAdaptation'])+(rank>=3 && s.Weapon?.AdaptationType===key ? Number(s.Weapon.AdaptationValue) : 0)
  }
  const weaponMax = (rank+2)*10
  const weaponLevel = read('weaponLevel',1,1,weaponMax)
  const passiveLevel = read(`skill:${s.Skills.Passive.Name}`,10,1,10)
  const passive = read('passive',1,0,1)
  const potentialUnlocked = level>=90 && star===5
  const gear = s.Gear?.Name ? read('favorite',0,0,2) : 0
  const enhance = `Enhance${s.BulletType}Rate`
  const base:Record<string,number> = {
    MaxHP:0, AttackPower:0, DefensePower:0, HealPower:0,
    AccuracyPoint:Number(s.AccuracyPoint), DodgePoint:Number(s.DodgePoint),
    CriticalPoint:Number(s.CriticalPoint), CriticalChanceResistPoint:Number(s.CriticalResistPoint??100),
    CriticalDamageRate:Number(s.CriticalDamageRate??20000), CriticalDamageResistRate:Number(s.CriticalDamageResistRate??5000),
    StabilityPoint:Number(s.StabilityPoint), Range:Number(s.Range), OppressionPower:Number(s.OppressionPower??100),
    OppressionResist:Number(s.OppressionResist??100), DefensePenetration:0, AmmoCount:Number(s.AmmoCount??0),
    [enhance]:10000, HealEffectivenessRate:10000,
  }
  const growthValues:Record<string,number>={}
  for(const key of ['MaxHP','AttackPower','DefensePower','HealPower','DefensePenetration']) {
    const raw = growth(Number(s[key+'1']??0),Number(s[key+'100']??0),level)
    const bonus = starBonuses[key]?.slice(0,star).reduce((a,b)=>a+b,0) ?? 0
    growthValues[key]=raw
    base[key] = Math.ceil(four(raw*(1+bonus/10000)))
  }
  const extra:Record<string,number> = {
    StabilityRate:2000,SightPoint:Number(s.SightPoint),RegenCost:700,AttackSpeed:10000,MoveSpeed:200,BlockRate:0,
    ExtendBuffDuration:10000,ExtendDebuffDuration:10000,HealRate:10000,DamageRatio2:10000,DamagedRatio2:10000,
    DamageRatio:10000,DamagedRatio:10000,IgnoreDelayCount:1,ChillDamagedIncrease:10000,
    ExDamagedRatio:10000,EnhanceExDamageRate:10000,EnhanceBasicsDamageRate:10000,ReduceWeakDamagedRate:10000,
    EnhanceExplosionRate:10000,EnhancePierceRate:10000,EnhanceMysticRate:10000,EnhanceSonicRate:10000,
  }
  const bonuses:Bonus[]=[]
  const flat:Record<string,number> = {}, ratio:Record<string,number> = {}, outer:Record<string,number> = {}
  function add(stat:string, amount:number,source:string) {
    if(amount) bonuses.push({stat,amount,source})
    const [key,kind] = stat.split('_')
    base[key] ??= Number(s[key]??extra[key])
    const bucket = kind==='Coefficient' ? ratio : kind==='BaseOuter' ? outer : flat
    bucket[key] = (bucket[key]??0)+amount
  }
  const slots = s.Equipment.map((category,index)=>{
    const items = equipment.filter(e=>e.Category===category && e.StatType.length && e.Tier>0 && e.Tier<=caps.EquipmentMaxLevel[index])
    const maxTier = Math.max(0,...items.map(e=>e.Tier))
    const tier = read(`gear:${index}`,1,0,maxTier)
    const item = items.find(e=>e.Tier===tier)
    const max = item?.MaxLevel ?? 1
    const lv = read(`gearLv:${index}`,max,1,max)
    item?.StatType.forEach((stat,i)=>{
      const [from,to] = item.StatValue[i]
      add(stat,max===1 ? to : growth(from,to,lv,max),`装备${index+1} · ${item.Name}`)
    })
    return { category,index,tier,maxTier,item,lv,max }
  })
  if(rank && s.Weapon) {
    const w = s.Weapon
    for(const key of Object.keys(starBonuses)) {
      add(key,growth(Number(w[key+'1']),Number(w[key+'100']),weaponLevel,100,w.StatLevelUpType),'固有武器')
    }
    if(rank>=4 && s.SquadType==='Main') add(enhance,1000,'固有武器')
  }
  const bonds = alts.map(alt=>{
    const lv = read(`bond:${alt.Id}`,20,1,caps.BondMaxLevel)
    const totals=alt.FavorStatType.map(()=>0)
    for(let i=1;i<lv;i++) {
      const row = alt.FavorStatValue[i<20 ? Math.floor(i/5) : 2+Math.floor(i/10)]
      row.forEach((n,j)=>totals[j]+=n)
    }
    alt.FavorStatType.forEach((key,j)=>add(key,totals[j],`好感 · ${alt.Name}`))
    return {alt,lv}
  })
  if(gear) s.Gear?.StatType.forEach((key,i)=>add(key,s.Gear!.StatValue[i][1],'爱用品'))
  const potential = Object.entries(potentialRates).map(([key,rate],i)=>{
    const lv = read(`potential:${i}`,0,0,caps.PotentialMax)
    const start = Number(s[key+'1'])
    const raw = Math.round(start+(Number(s[key+'100'])-start)*four(89/99))
    const initial = raw*(rate/10000)
    const amount = potentialUnlocked ? Math.ceil(initial+raw*(lv*20/10000))-Math.ceil(initial) : 0
    add(key,amount,'能力解放')
    return {key,lv,amount}
  })
  // WeaponPassive contains only the additional effects, even when its description repeats the original.
  if(passive) for(const skill of rank>=2 ? ['Passive','WeaponPassive'] : ['Passive']) {
    for(const effect of s.Skills[skill]?.Effects??[]) {
      if(effect.Stat && effect.Value) add(effect.Stat,effect.Value[0][passiveLevel-1],skill==='Passive'?'被动技能':'被动技能＋')
    }
  }
  for(const b of battle) add(b.stat,b.amount,b.source)
  const defaults=Object.keys(base)
  for(const [key,n] of Object.entries(extra)) base[key]??=Number(s[key]??n)
  const stats = Object.entries(base).map(([key,raw])=>{
    const limit = limits[key]
    const coefficient = limit ? clamp(ratio[key]??0,limit.RatioMin,limit.RatioMax) : ratio[key]??0
    const result = Math.round(four((raw+(flat[key]??0))*(1+coefficient/10000)))+(outer[key]??0)
    const total = limit ? clamp(result,limit.Min,limit.Max) : result
    let value = total.toLocaleString('zh-CN')
    const offset=/^Enhance(Explosion|Mystic|Pierce|Sonic|Chemical)Rate$/.test(key) ? 10000 :
      ['HealEffectivenessRate','HealRate','DamageRatio','DamagedRatio','DamageRatio2','DamagedRatio2','ExDamagedRatio','EnhanceExDamageRate','EnhanceBasicsDamageRate','ReduceWeakDamagedRate','ChillDamagedIncrease'].includes(key) ? -10000 : 0
    const percent=!!offset || key.endsWith('Rate') || key.startsWith('Extend') || key==='AttackSpeed'
    const display=(total+offset)/(percent?100:1)
    if(!Number.isFinite(total)) value='缺少数据'
    else if(key==='AmmoCount') value=s.Skills.Normal ? `${total} (${s.AmmoCost})` : '—'
    else if(percent) value=`${display}%`
    const initial=growthValues[key]??raw
    return {key,total,value,display,percent,initial,stars:raw-initial,raw,flat:flat[key]??0,
      outer:outer[key]??0,coefficient,uncapped:ratio[key]??0,result,offset,
      sources:bonuses.filter(b=>b.stat.split('_')[0]===key)}
  })
  const support=s.SquadType==='Support' ? Object.entries(supportRates).map(([key,rate])=>{
    const row=stats.find(x=>x.key===key)!
    const permanent=row.sources.filter(b=>!battle.some(x=>x.source===b.source))
    const sum=(kind:string)=>permanent.reduce((n,b)=>n+((b.stat.split('_')[1]??'Base')===kind?b.amount:0),0)
    const inherited=Math.round(four((row.raw+sum('Base'))*(1+sum('Coefficient')/10000)))+sum('BaseOuter')
    return {key,rate,amount:Math.floor(inherited*rate)}
  }) : []
  const requirement=gearRequirement(gear,bonds.find(b=>b.alt.Id===s.Id)?.lv??1)
  return {bonuses,defaults,support,requirement,terrain,level,star,rank,weaponLevel,weaponMax,gear,slots,bonds,potential,potentialUnlocked,passive,passiveLevel,stats}
}
