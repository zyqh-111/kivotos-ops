import type {Student} from './student-data'
import type {Bonus} from './student-stats'

export type EffectChoice={
  skillIcon?:string; skillName?:string
  id:string; source:string; stat:string; channel:string; values:number[][]; same:number
  duration?:number; level:number; stacks:number; start:number
}

export function choices(target:Student,source:Student,side:'Self'|'Ally'|'Enemy',build:Record<string,number>) {
  const result:EffectChoice[]=[]
  const receiver=side==='Ally'?`Ally${target.SquadType}`:side
  for(const key of ['Ex','Public','GearPublic','ExtraPassive']) {
    const base=source.Skills[key]
    if(!base) continue
    const parent=key==='GearPublic'?'Public':key
    const group=parent==='Ex'?'EX':parent==='Public'?'普通':'辅助'
    ;[base,...base.ExtraSkills??[]].forEach((skill,part)=>{
      skill.Effects?.forEach((e,index)=>{
        if(e.Type!=='Buff' || !e.Target?.includes(receiver) || !e.Stat || !e.Value?.[0]?.length) return
        if(e.Restrictions?.some(r=>{
          const actual=target[r.Property]
          if(r.Operand==='Equal') return actual!==r.Value
          if(r.Operand==='NotEqual') return actual===r.Value
          if(!Array.isArray(r.Value)) return true
          const within=Number(actual)>=r.Value[0] && Number(actual)<=r.Value[1]
          return r.Operand==='Between'?!within:r.Operand==='NotBetween'?within:true
        })) return
        const max=e.Value[0].length
        const id=`${source.Id}-${key}-${part}-${index}-${side}`
        result.push({id,source:`${source.Name} · ${group} · ${skill.Name??base.Name}`,stat:e.Stat,
          skillIcon:skill.Icon??base.Icon,skillName:skill.Name??base.Name,
          channel:`${e.OverrideSlot??parent}:${e.Channel}`,values:e.Value,same:e.StackSame??0,
          duration:e.Duration===undefined?undefined:e.Duration/1000,
          level:Math.max(1,Math.min(max,side==='Self'?build[`skill:${base.Name}`]??max:max)),stacks:1,start:0})
      })
    })
  }
  return result
}

export function effectAmount(e:EffectChoice) {
  return e.values[e.same?0:e.stacks-1][e.level-1]*(e.same?e.stacks:1)
}
export function resolveEffects(active:EffectChoice[],time:number) {
  const statuses:Record<string,string>={}
  const bonuses:Bonus[]=[]
  const slots=new Map<string,string>()
  // A later application replaces the previous effect on the same stat and channel.
  for(const e of [...active].sort((a,b)=>a.start-b.start)) {
    if(time<e.start) {statuses[e.id]='未开始';continue}
    const key=e.stat.split('_')[0]+':'+e.channel
    const prev=slots.get(key)
    if(prev!==undefined) statuses[prev]='已被覆盖'
    slots.set(key,e.id)
    statuses[e.id]=e.duration!==undefined && time>=e.start+e.duration ? '已结束' : '生效中'
  }
  for(const e of active) if(statuses[e.id]==='生效中') {
    const amount=effectAmount(e)
    bonuses.push({source:`战斗 · ${e.source}`,stat:e.stat,amount})
  }
  return {bonuses,statuses}
}
