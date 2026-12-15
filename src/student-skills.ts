import units from '../data/cn/summons.min.json' with {type:'json'}
import type {Skill, Student} from './student-data'

type Unit = {Name:string; Range?:number; AmmoCount?:number; AmmoCost?:number}
export function attackDetails(skill:Skill, unit:Unit) {
  const frames=skill.Frames?.AttackReloadDuration
  const effects=skill.Effects??[]
  const scale=effects.length===1 ? effects[0].Scale : undefined
  return [
    scale?.length && `倍率 ${[...new Set(scale)].map(n=>`${n/100}%`).join(' / ')}`,
    unit.Range && `射程 ${unit.Range}`,
    unit.AmmoCount && `装弹 ${unit.AmmoCount}`,
    unit.AmmoCost && `消耗 ${unit.AmmoCost}`,
    frames && `换弹 ${(frames/30).toFixed(2)} 秒`
  ].filter(Boolean)
}

export function relatedSkills(student:Student,key:string,skill:Skill) {
  type Entry={skill:Skill; unit?:Unit; type?:string}
  const entries:Entry[]=(skill.ExtraSkills??[]).map(child=>({skill:child,type:child.Type}))
  for(const summon of student.Summons) {
    if(summon.SourceSkill!==key) continue
    const unit=units.find(u=>u.Id===summon.Id)
    if(!unit) continue
    for(const child of unit.Skills) entries.push({skill:child as Skill,unit,type:child.Type})
  }
  return entries
}
