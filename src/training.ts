import type {Student,Equipment} from './student-data'
import {calculateStats, growth, caps} from './student-stats.ts'
import summons from '../data/cn/summons.min.json' with {type:'json'}
import config from '../data/config.min.json' with {type:'json'}

type Build=Record<string,number>
type Panel=ReturnType<typeof calculateStats>
export function materials(material:number,from:number,to:number) {
  let cost=0,books=0
  const artifacts:Build={}
  for(const row of config.PotentialMaterial.slice(Math.max(0,from),Math.min(caps.PotentialMax,Math.max(0,to)))) {
    const id=material+row.ArtifactGrade
    artifacts[id]=(artifacts[id]??0)+row.ArtifactAmount
    cost+=row.CostAmount
    books+=row.BookAmount
  }
  return {cost,books,artifacts}
}

export function summonStats(s:Student,panel:Panel,build:Build,index:number) {
  const info=s.Summons[index]
  const unit=summons.find(x=>x.Id===info?.Id)
  if(!unit) return
  const skill=s.Skills[info.SourceSkill]
  const max=info.SourceSkill==='Ex'?5:10
  const lv=Math.min(max,Math.max(1,build[`skill:${skill.Name}`]??max))
  const effects=[skill,...skill.ExtraSkills??[]].flatMap(k=>k.Effects??[])
    .filter(e=>e.Type==='Summon' && e.SummonId===unit.Id)
  const obstacle=unit.Type==='Obstacle'
  const inherited=obstacle?[]:panel.bonuses.filter(b=>/^(装备|固有武器|爱用品)/.test(b.source))
  const data:Record<string,unknown>={...unit}
  if(info.Id===99999) Object.assign(data,{MaxHP1:info.ObstacleMaxHP1,MaxHP100:info.ObstacleMaxHP100})
  const limits:Record<string,{Min:number;Max:number;RatioMin:number;RatioMax:number}>=config.StatLimit.Summoned
  const rows=panel.stats.flatMap(({key})=>{
    const start=data[key+'1']
    const raw=typeof start==='number'?growth(start,Number(data[key+'100']),panel.level):data[key]
    if(typeof raw!=='number' || (obstacle && key!=='MaxHP')) return []
    let flat=0,ratio=0,transfer=0
    for(const b of inherited) {
      if(b.stat===key || b.stat===key+'_Base') flat+=b.amount
      if(b.stat===key+'_Coefficient') ratio+=b.amount
    }
    for(const e of effects) if(e.CasterStat===key && e.Value) {
      transfer+=Math.round(panel.stats.find(r=>r.key===key)!.total*(e.Value[0][lv-1]/10000))
    }
    const limit=unit.Type==='Summoned'?limits[key]:undefined
    if(limit) ratio=Math.max(limit.RatioMin,Math.min(limit.RatioMax,ratio))
    const result=Math.round(+((raw+flat+transfer)*(1+ratio/10000)).toFixed(4))
    const total=limit?Math.max(limit.Min,Math.min(limit.Max,result)):result
    return [{key,raw,flat,ratio,transfer,total}]
  })
  return {name:unit.Name,skill:skill.Name,lv,rows}
}

export function copyTraining(source:Student,target:Student,equipment:Equipment[],saved:Build,current:Build,potential:boolean,alts:boolean) {
  const p=calculateStats(source,[source],equipment,saved)
  const next={...current,star:Math.max(target.StarGrade,p.star),studentLevel:p.level,weaponRank:p.rank,
    weaponLevel:p.weaponLevel,passive:p.passive,favorite:target.Gear?.Name?p.gear:0,
    [`bond:${target.Id}`]:p.bonds[0].lv}
  for(const [key,skill] of Object.entries(target.Skills)) {
    const origin=source.Skills[key]
    if(!origin?.Name || !skill.Name) continue
    const max=Math.max(1,...(skill.Parameters??[]).map(x=>x.length),skill.Cost?.length??1)
    next[`skill:${skill.Name}`]=Math.max(1,Math.min(max,saved[`skill:${origin.Name}`]??max))
  }
  for(const slot of p.slots) {
    next[`gear:${slot.index}`]=slot.tier
    next[`gearLv:${slot.index}`]=slot.lv
    if(potential) next[`potential:${slot.index}`]=p.potential[slot.index].lv
  }
  if(alts) target.FavorAlts?.forEach((id,i)=>{
    const other=source.FavorAlts?.[i]
    if(other) next[`bond:${id}`]=Math.max(1,Math.min(caps.BondMaxLevel,saved[`bond:${other}`]??20))
  })
  const normalized=calculateStats(target,[target],equipment,next)
  for(const slot of normalized.slots) {
    next[`gear:${slot.index}`]=slot.tier
    next[`gearLv:${slot.index}`]=slot.lv
  }
  return next
}
