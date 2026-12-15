<script setup lang="ts">
import {computed,ref} from 'vue'
import {Trash2,Activity,Plus,RotateCcw,Check} from 'lucide-vue-next'
import {choices,resolveEffects,effectAmount,type EffectChoice} from './battle'
import {bonusText} from './student-stats'
import {image,type Student} from './student-data'
import LevelControl from './LevelControl.vue'
import SkillIcon from './SkillIcon.vue'
import RememberedDetails from './RememberedDetails.vue'
const props=defineProps<{student:Student;students:Student[];build:Record<string,number>;names:Record<string,string>;active:EffectChoice[];time:number}>()
const emit=defineEmits<{change:[active:EffectChoice[]];clock:[seconds:number]}>()
const side=ref<'Self'|'Ally'|'Enemy'>('Self')
const id=ref<number>()
const sources=computed(()=>props.students.filter(s=>s.Id!==props.student.Id && choices(props.student,s,side.value,{}).length))
const source=computed(()=>side.value==='Self'?props.student:sources.value.find(s=>s.Id===id.value))
const groups=computed(()=>{
  const bySkill=new Map<string,EffectChoice[]>()
  if(source.value) for(const e of choices(props.student,source.value,side.value,props.build)){
    const group=e.id.split('-').slice(0,3).join('-')
    if(!bySkill.has(group)) bySkill.set(group,[])
    bySkill.get(group)!.push(e)
  }
  return [...bySkill.values()]
})
const added=(e:EffectChoice)=>props.active.some(a=>a.id===e.id)
const icons=import.meta.glob<string>('../images/buff/*.webp',{eager:true,import:'default'})
const aliases:Record<string,string>={AttackPower:'ATK',DefensePower:'DEF',MaxHP:'MAXHP',AccuracyPoint:'HIT',DodgePoint:'Dodge',CriticalPoint:'CriticalChance',CriticalDamageRate:'CriticalDamage',RegenCost:'CostRegen'}
function effectIcon(e:EffectChoice){
  const key=e.stat.split('_')[0]
  const positive=(effectAmount(e)>0)!==key.startsWith('DamagedRatio')
  return icons[`../images/buff/${positive?'Buff':'Debuff'}_${aliases[key]??key}.webp`]
}
const statuses=computed(()=>resolveEffects(props.active,props.time).statuses)
const label=(e:EffectChoice)=>props.names[e.stat.split('_')[0]]??e.stat
const bullet=(e:EffectChoice)=>props.students.find(s=>s.Id===Number(e.id.split('-')[0]))?.BulletType
const statusClass=(status:string)=>({'生效中':'active','未开始':'pending','已结束':'ended','已被覆盖':'overridden'}[status]??'ended')
function edit(item:EffectChoice,change:Partial<EffectChoice>) {
  emit('change',props.active.map(e=>e.id===item.id?{...e,...change}:e))
}
function seconds(event:Event) {
  return Math.max(0,(event.target as HTMLInputElement).valueAsNumber||0)
}
</script>
<template>
  <RememberedDetails name="battle-effects" class="stat-info battle-effects">
    <summary><Activity :size="18"/>战斗效果模拟 <small>{{ active.length }} 项</small></summary>
    <div>
      <select v-model="side" aria-label="效果来源" @change="id=undefined">
        <option value="Self">自身</option><option value="Ally">友方</option><option value="Enemy">敌方</option>
      </select>
      <select v-if="side!=='Self'" v-model="id" aria-label="施放学生">
        <option disabled :value="undefined">选择施放学生</option>
        <option v-for="s in sources" :key="s.Id" :value="s.Id">{{ s.Name }}</option>
      </select>
      <label>战斗时间 <input type="number" min="0" step="0.1" :value="time" @input="emit('clock',seconds($event))"> 秒</label>
      <button class="action" @click="emit('change',[]);emit('clock',0)"><RotateCcw :size="15"/>清空模拟</button>
    </div>
    <small>按已触发的属性效果模拟，时间从效果生效时算起。未标时长的条件效果按持续生效处理。</small>
    <div v-if="!groups.length && side==='Self'">无可模拟的自身属性效果</div>
    <div v-if="source && groups.length" class="caster"><img :src="image(`student/icon/${source.Id}.webp`)" alt="">{{ source.Name }}</div>
    <section v-for="group in groups" :key="group[0].id">
      <strong class="caster"><SkillIcon :icon="group[0].skillIcon" :bullet="bullet(group[0])"/>{{ group[0].skillName }}</strong>
      <div v-for="e in group" :key="e.id" class="effect-option">
        <span><img v-if="effectIcon(e)" :src="effectIcon(e)" alt="">{{ label(e) }}</span>
        <b>{{ bonusText(e.stat,effectAmount(e)) }}</b>
        <button class="action" :disabled="added(e)" @click="emit('change',[...active,{...e,start:time}])"><component :is="added(e)?Check:Plus" :size="14"/>{{ added(e)?'已添加':'添加' }}</button>
      </div>
    </section>
    <article v-for="e in active" :key="e.id">
      <div class="active-source"><SkillIcon :icon="e.skillIcon" :bullet="bullet(e)"/><b>{{ e.source }}</b><strong :class="statusClass(statuses[e.id])">{{ statuses[e.id] }}</strong>
      <button class="action" title="移除效果" @click="emit('change',active.filter(a=>a.id!==e.id))"><Trash2 :size="14"/></button>
      </div>
      <div class="effect-option"><span><img v-if="effectIcon(e)" :src="effectIcon(e)" alt="">{{ label(e) }}</span><b>{{ bonusText(e.stat,effectAmount(e)) }}</b></div>
      <div>等级 <LevelControl label="模拟等级" :value="e.level" :max="e.values[0].length" @change="edit(e,{level:$event})"/>
        <template v-if="(e.same||e.values.length)>1">层数 <LevelControl label="模拟层数" :value="e.stacks" :max="e.same||e.values.length" @change="edit(e,{stacks:$event})"/></template>
      </div>
      <label>生效时间 <input type="number" min="0" step="0.1" :value="e.start" @input="edit(e,{start:seconds($event)})"> 秒</label>
      · {{ e.duration===undefined?'条件持续':`持续 ${e.duration} 秒` }}
    </article>
  </RememberedDetails>
</template>
<style scoped>
.battle-effects > div,article > div { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
article { border-top:1px solid #bdd6e3; padding-block:8px; }
.caster,.effect-option { display:flex; align-items:center; gap:8px; }
.caster { margin-top:10px; font-weight:700; }
.caster img { width:32px; height:32px; border-radius:50%; object-fit:cover; }
.active-source { flex-wrap:wrap; }
.active-source > b { flex:1; min-width:120px; }
.active-source > .action { margin-left:auto; }
.caster :deep(.skill-icon),.active-source :deep(.skill-icon) { width:40px; height:46px; flex:none; }
.caster :deep(.skill-icon img),.active-source :deep(.skill-icon img) { width:38px; height:38px; border-radius:0; }
.effect-option { border-bottom:1px solid #d4e6ef; flex-wrap:wrap; }
article strong.pending { background:#e6eff5; color:#3b6079; }
article strong.ended { background:#e7ebef; color:#50575e; }
article strong.overridden { background:#fff0ca; color:#775006; }
.effect-option span { flex:1; min-width:80px; }
.effect-option img { width:19px; height:22px; object-fit:contain; margin-right:4px; vertical-align:middle; }
.effect-option b { font-variant-numeric:tabular-nums; color:#195e88; }
article strong { color:#086859; background:#dcf5ed; padding:3px 6px; border-radius:4px; }
select { padding:5px; max-width:100%; color:inherit; }
</style>
