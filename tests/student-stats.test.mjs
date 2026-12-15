import test from 'node:test'
import assert from 'node:assert/strict'
import { shareSlots,studentKey,modeGroups,buildKey } from '../src/student-modes.ts'
import students from '../data/cn/students.min.json' with { type:'json' }
import items from '../data/cn/equipment.min.json' with { type:'json' }
import { bonusText, calculateStats, preset, selectStars, derived } from '../src/student-stats.ts'
test('dual modes share training by slot and keep other outfits independent',()=>{
  const all=Object.values(students)
  for(const group of modeGroups) {
    for(const id of group) {
      const source=all.find(s=>s.Id===id)
      const target=all.find(s=>s.Id!==id && group.includes(s.Id))
      assert.equal(studentKey(id),studentKey(target.Id))
      assert.equal(buildKey(id),buildKey(target.Id))
      assert.notEqual(buildKey(id),buildKey(source.FavorAlts[0]))
      const build=shareSlots({[`bond:${id}`]:41,[`skill:${source.Skills.Passive.Name}`]:6},source,all)
      assert.equal(build[`bond:${target.Id}`],41)
      assert.equal(build[`skill:${target.Skills.Passive.Name}`],6)
    }
  }
})
test('bonuses distinguish percentage points, relative changes and flat values',()=>{
  assert.equal(bonusText('EnhanceExplosionRate_Base',6491),'+64.91 个百分点')
  assert.equal(bonusText('AttackPower_Coefficient',-2100),'-21%')
  assert.equal(bonusText('AccuracyPoint_Base',451),'+451')
})
import {materials,copyTraining,summonStats} from '../src/training.ts'
import {choices,resolveEffects} from '../src/battle.ts'
import {attackDetails,relatedSkills} from '../src/student-skills.ts'

test('atlas covers student and summoned attacks, forms and linked skills',()=>{
  let attacks=0,linked=0
  for(const s of Object.values(students)){
    const entries=Object.entries(s.Skills).flatMap(([key,skill])=>relatedSkills(s,key,skill))
    if(entries.length) linked++
    if(s.Skills.Normal || entries.some(e=>e.type==='Normal')) attacks++
    if(s.Skills.Normal) assert.ok(attackDetails(s.Skills.Normal,s).length)
    for(const e of entries) assert.ok(e.skill.Name || e.type==='Normal',String(s.Id))
  }
  assert.equal(attacks,200)
  assert.equal(linked,32)
  const hina=students[10086]
  assert.equal(relatedSkills(hina,'Ex',hina.Skills.Ex).length,3)
  assert.ok(attackDetails(hina.Skills.Normal,hina).includes('换弹 2.50 秒'))
  assert.equal(relatedSkills(students[20007],'Ex',students[20007].Skills.Ex)[0].type,'Passive')
})

const equipment = Object.values(items)
function panel(s,build) {
  return calculateStats(s,[s,...s.FavorAlts.map(id=>students[id])],equipment,build)
}
function values(s,build) {
  return Object.fromEntries(panel(s,build).stats.map(row=>[row.key,row.value]))
}
const nagisa = students[20048]
const aru = students[10000]
test('battle channels, time bounds, stacking and reset',()=>{
  const [first]=choices(aru,students[10035],'Ally',{})
  const [second,normal]=choices(aru,students[10085],'Ally',{})
  const [negative]=choices(aru,students[10028],'Enemy',{})
  second.start=2
  const effects=[first,second,normal,negative]
  assert.equal(resolveEffects(effects,1).statuses[second.id],'未开始')
  const applied=resolveEffects(effects,2)
  assert.equal(applied.statuses[first.id],'已被覆盖')
  assert.equal(applied.bonuses.length,3)
  assert.equal(resolveEffects(effects,28).statuses[second.id],'已结束')
  assert.equal(resolveEffects(effects,40).bonuses.length,0)
  const [stack]=choices(students[10022],students[10022],'Self',{})
  stack.stacks=5
  assert.equal(resolveEffects([stack],0).bonuses[0].amount,stack.values[0][9]*5)
  const simulate=b=>calculateStats(aru,[aru],equipment,{},b)
  const original=simulate([])
  const boosted=simulate(applied.bonuses)
  assert.ok(boosted.stats[1].total>original.stats[1].total)
  assert.ok(boosted.stats[2].total<original.stats[2].total)
  assert.deepEqual(simulate(resolveEffects([],2).bonuses),original)
})
test('material intervals add up at each level',()=>{
  assert.equal(materials(150,0,0).cost,0)
  assert.deepEqual(materials(150,0,1),{cost:100000,books:2,artifacts:{150:10}})
  const full=materials(150,0,25)
  assert.equal(full.cost,3500000)
  assert.equal(full.books,70)
  for(let n=1;n<=25;n++) {
    const a=materials(150,0,n-1),b=materials(150,n-1,n),c=materials(150,0,n)
    assert.equal(a.cost+b.cost,c.cost)
    assert.equal(a.books+b.books,c.books)
    for(const id in c.artifacts) assert.equal((a.artifacts[id]??0)+(b.artifacts[id]??0),c.artifacts[id])
  }
})
test('copy keeps excluded fields and clamps levels',()=>{
  const result=copyTraining(aru,nagisa,equipment,{...preset(aru,true),'gearLv:0':999},{'potential:0':3,'bond:20024':7},false,false)
  assert.equal(result['potential:0'],3)
  assert.equal(result['bond:20024'],7)
  assert.equal(result['gearLv:0'],70)
  assert.equal(result.favorite,0)
})
test('summons inherit independently',()=>{
  let count=0
  for(const s of Object.values(students).filter(x=>x.Summons.length)) {
    const build=preset(s,true),p=panel(s,build),original=structuredClone(p.stats)
    s.Summons.forEach((info,i)=>{
      const unit=summonStats(s,p,build,i)
      assert.ok(unit.rows.length && unit.rows.every(r=>Number.isFinite(r.total)),s.Name)
      if(info.Id===99999) assert.equal(unit.rows[0].flat,0)
      if(s.Id===10003) assert.equal(unit.rows[0].transfer,Math.round(p.stats[0].total*1.6006))
      count++
    })
    assert.deepEqual(p.stats,original)
  }
  assert.equal(count,24)
})
test('bond segments, gear requirements and mid-level equipment',()=>{
  for(const [lv,req] of [[14,15],[15,0],[19,20],[20,0]]) {
    assert.equal(panel(aru,{favorite:lv<16?1:2,'bond:10000':lv}).requirement,req)
  }
  assert.equal(panel(nagisa,{favorite:2}).gear,0)
  const p=panel(nagisa,{'gearLv:1':5})
  assert.equal(p.bonuses.find(x=>x.source.startsWith('装备2')).amount,475)
  for(const i of [4,5,9,10,14,15,19,20,29,30,39,40,49]) {
    const hp=n=>panel(nagisa,{'bond:20048':n}).stats[0].total
    assert.equal(hp(i+1)-hp(i),nagisa.FavorStatValue[i<20?Math.floor(i/5):2+Math.floor(i/10)][1])
  }
})
test('support, passive, potential and derived limits',()=>{
  assert.deepEqual(panel(nagisa,{}).support.map(r=>r.amount),[450,49,4,106])
  assert.equal(values(aru,{...selectStars(5,1)}).CriticalDamageRate,'253.2%')
  assert.notEqual(values(aru,selectStars(5,2)).CriticalDamageRate,'253.2%')
  assert.equal(values(aru,{...selectStars(5,2),passive:0}).CriticalDamageRate,'200%')
  for(const star of [4,5]) for(const studentLevel of [89,90]) {
    const p=panel(aru,{studentLevel,star,'potential:0':25})
    assert.equal(p.potential[0].amount>0,star===5&&studentLevel===90)
  }
  assert.deepEqual(derived(0,0,2000,100,100),{reduction:0,minimum:.2,chance:0})
  assert.equal(derived(1000,9000,2000,1100,100).minimum,1)
  assert.equal(derived(1000,9000,2000,1100,100).chance,.6)
})

test('A1: fresh, reset and re-promoted builds agree for every student',()=>{
  for(const s of Object.values(students)) {
    const reset=preset(s,false)
    for(const key of Object.keys(reset)) {
      if(key.startsWith('gear:')) reset[key]=1
      if(key.startsWith('bond:')) reset[key]=20
    }
    const saved={...reset,...selectStars(5,4),...selectStars(4),...selectStars(5)}
    assert.deepEqual(values(s,{star:5}),values(s,JSON.parse(JSON.stringify(saved))),s.Name)
    assert.equal(panel(s,{star:5}).rank,0)
  }
  const v=values(aru,{star:5})
  assert.deepEqual([v.MaxHP,v.AttackPower],['4,949','967'])
})
test('A2 and A3: equip, adjust, reload, change terrain, remove',()=>{
  const build=preset(aru,false)
  for(const rank of [1,2,3,4,2,0]) {
    Object.assign(build,selectStars(5,rank))
    const p=panel(aru,build)
    assert.equal(p.weaponLevel,rank?20+rank*10:1)
    assert.equal(p.terrain.Street,rank>=3?5:4)
    assert.equal(p.terrain.Indoor,aru.IndoorBattleAdaptation)
    assert.equal(aru.StreetBattleAdaptation,4)
    if(rank===1 || rank===4) {
      const v=values(aru,build)
      assert.deepEqual([v.MaxHP,v.AttackPower],rank===1?['5,058','1,154']:['6,587','1,597'])
      build.weaponLevel=1
      const manual=values(aru,JSON.parse(JSON.stringify(build)))
      assert.deepEqual([manual.MaxHP,manual.AttackPower],['3,580','727'])
    }
  }
})

// Schale DB student page, JP server, default / reset / maximum.
test('Nagisa (swimsuit) reference values',()=>{
  for(const [build,expected] of [
    [{},['4,505','496','98','2,135','344','253.2%']],
    [preset(nagisa,false),['3,300','297','98','2,000','264','253.2%']],
    [preset(nagisa,true),['66,331','6,617','2,239','8,658','744','286.12%']],
  ]) {
    const v=values(nagisa,build)
    assert.deepEqual([v.MaxHP,v.AttackPower,v.DefensePower,v.HealPower,v.CriticalPoint,v.CriticalDamageRate],expected)
    assert.equal(v.AmmoCount,'—')
  }
})
test('Aru with favorite item, alternate bonds and upgraded passive',()=>{
  const v=values(aru,preset(aru,true))
  assert.deepEqual([v.MaxHP,v.AttackPower,v.AccuracyPoint,v.CriticalDamageRate,v.EnhanceExplosionRate,v.AmmoCount],
    ['50,874','10,460','1,055','359.54%','210%','5 (1)'])
})
test('equipment level, weapon and potential limits',()=>{
  const p=panel(nagisa,{'gearLv:0':70,weaponRank:4,'potential:0':25})
  assert.equal(p.slots[0].lv,10)
  assert.equal(p.rank,0)
  assert.equal(p.potential[0].amount,0)
  assert.equal(panel(nagisa,{star:5,weaponRank:2,weaponLevel:60}).weaponLevel,40)
  assert.equal(values(nagisa,{passive:0}).CriticalDamageRate,'200%')
})
test('all students have valid totals and all slots at maximum',()=>{
  for(const s of Object.values(students)) {
    for(const build of [{},preset(s,false),preset(s,true)]) {
      const p=panel(s,build)
      assert.ok(p.stats.every(x=>Number.isFinite(x.total) && !x.value.includes('undefined')),s.Name)
      for(const row of p.stats) {
        const sum=kind=>row.sources.filter(b=>(b.stat.split('_')[1]??'Base')===kind).reduce((n,b)=>n+b.amount,0)
        assert.equal(row.uncapped,sum('Coefficient'))
        assert.equal(row.result,Math.round(+((row.initial+row.stars+sum('Base'))*(1+row.coefficient/10000)).toFixed(4))+sum('BaseOuter'))
      }
      if(build.star===5) assert.ok(p.slots.every(x=>x.item && x.lv===x.max),s.Name)
    }
  }
})
