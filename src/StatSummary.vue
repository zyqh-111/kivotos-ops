<script setup lang="ts">
import {computed,ref,watch,onUnmounted} from 'vue'
import {SlidersHorizontal,ChartNoAxesColumn,Layers,Calculator,GitCompare,Camera,Undo2} from 'lucide-vue-next'
import {bonusText,derived,type calculateStats} from './student-stats'
import {image,type Student} from './student-data'
import RememberedDetails from './RememberedDetails.vue'
type Panel=ReturnType<typeof calculateStats>
const props=defineProps<{panel:Panel;student:Student;before?:Panel;names:Record<string,string>;simulating:boolean}>()
function sourceIcon(source:string,key:string) {
  const slot=props.panel.slots.find(s=>source.startsWith(`装备${s.index+1} · `))
  if(slot?.item) return image(`equipment/icon/${slot.item.Icon}.webp`)
  const bond=props.panel.bonds.find(b=>source===`好感 · ${b.alt.Name}`)
  if(bond) return image(`student/icon/${bond.alt.Id}.webp`)
  if(source==='固有武器') return image(`weapon/${props.student.WeaponImg}.webp`)
  if(source==='爱用品') return image(`gear/full/${props.student.Id}.webp`)
  if(source.startsWith('被动技能')) return image(`skill/${props.student.Skills[source.endsWith('＋')?'WeaponPassive':'Passive']?.Icon}.webp`)
  return statIcon(key)
}
defineEmits<{capture:[];restore:[]}>()
const icons=import.meta.glob<string>('../images/staticon/svg/*.svg',{eager:true,import:'default'})
function statIcon(key:string) {
  return icons[`../images/staticon/svg/${key.startsWith('Enhance')?'EnhanceRate':key}.svg`]
}
const pref='atlas-visible-stats'
const visible=ref<string[]>()
try {
  const stored=JSON.parse(localStorage.getItem(pref)??'null')
  if(Array.isArray(stored)) visible.value=stored
} catch {}
const settings=ref(false)
const selected=ref('')
const resistance=ref(100)
const rows=computed(()=>props.panel.stats.filter(r=>(visible.value??props.panel.defaults).includes(r.key)))
const sections=computed(()=>{
  const groups:Record<string,string[]>={基础:[],战斗:[],特殊:[]}
  for(const {key} of props.panel.stats) {
    const section=/^(MaxHP|AttackPower|DefensePower|HealPower|AccuracyPoint|DodgePoint|CriticalPoint|CriticalDamageRate|StabilityPoint|Range|AmmoCount)$/.test(key)?'基础':/^(Enhance|Extend|Chill|ReduceWeak|Ignore)/.test(key)?'特殊':'战斗'
    groups[section].push(key)
  }
  return groups
})
const detail=computed(()=>props.panel.stats.find(r=>r.key===selected.value))
const derivedStats=computed(()=>{
  const v=Object.fromEntries(props.panel.stats.map(r=>[r.key,r.total]))
  return derived(v.DefensePower,v.StabilityPoint,v.StabilityRate,v.CriticalPoint,Math.max(0,resistance.value||0))
})
function show(keys?:string[]) {
  visible.value=keys
  selected.value=''
  try { localStorage.setItem(pref,JSON.stringify(keys??null)) } catch {}
}
function toggle(key:string) {
  const set=new Set(visible.value??props.panel.defaults)
  if(set.has(key)) set.delete(key)
  else set.add(key)
  show([...set])
}
const differences=computed(()=>props.panel.stats.flatMap(row=>{
  const old=props.before?.stats.find(r=>r.key===row.key)
    if(!old || old.value===row.value || !Number.isFinite(row.display) || !Number.isFinite(old.display)) return []
  const delta=row.display-old.display
  return [{...row,old:old.value,change:`${delta>0?'+':''}${+delta.toFixed(2)}${row.percent?' 个百分点':''}`,
    ratio:old.display?` (${(100*delta/Math.abs(old.display)).toFixed(2)}%)`:''}]
}))
const pct=(value:number)=>`${(value*100).toFixed(2)}%`
const flash=ref<Record<string,number>>({})
let timeout:number
watch(()=>[props.panel.stats,props.student.Id] as const,([rows,id],[last,oldId])=>{
  window.clearTimeout(timeout)
  flash.value={}
  if(id!==oldId) return
  for(const row of rows) {
    const old=last.find(r=>r.key===row.key)
    if(old) flash.value[row.key]=+(row.display-old.display).toFixed(2)
  }
  timeout=window.setTimeout(()=>flash.value={},1100)
})
onUnmounted(()=>window.clearTimeout(timeout))
</script>

<template>
  <section class="attribute-summary">
    <div class="potential-heading"><h2>{{ simulating?'战斗模拟':'养成属性' }} · Lv.{{ panel.level }}</h2>
      <button class="action" title="自定义属性" :aria-expanded="settings" @click="settings=!settings"><SlidersHorizontal :size="16"/></button>
    </div>
    <div v-if="settings" class="stat-options">
      <button class="action" @click="show()">恢复默认</button>
      <button class="action" @click="show(panel.stats.map(r=>r.key))">全部显示</button>
      <template v-for="(keys,section) in sections" :key="section">
        <strong style="grid-column:1/-1">{{ section }}</strong>
        <label v-for="key in keys" :key="key"><input type="checkbox" :checked="rows.some(r=>r.key===key)" @change="toggle(key)">{{ names[key]??key }}</label>
      </template>
    </div>
    <dl class="profile-facts stats">
      <div v-for="r in rows" :key="r.key">
        <dt><button :aria-expanded="selected===r.key" @click="selected=selected===r.key?'':r.key" :title="names[r.key]+'来源'">
          <img v-if="statIcon(r.key)" :src="statIcon(r.key)" alt="">
          {{ names[r.key]??r.key }}
        </button></dt><dd>{{ r.value }}<small v-if="flash[r.key]" class="stat-flash" :class="{loss:flash[r.key]<0}">{{ flash[r.key]>0?'+':'' }}{{ flash[r.key] }}{{ r.percent?'%':'' }}</small></dd>
      </div>
    </dl>
    <details v-if="detail" :key="detail.key" open class="stat-info">
      <summary><ChartNoAxesColumn :size="18"/>{{ names[detail.key] }} · 来源明细</summary>
      <template v-if="!Number.isFinite(detail.total)">缺少数据</template>
      <template v-else-if="detail.value!=='—'">
        <div>基础成长 {{ detail.initial }} · 星级 +{{ detail.stars }}</div>
        <template v-for="group in [{name:'固定值',test:(s:string)=>!s.endsWith('_Coefficient')&&!s.endsWith('_BaseOuter')},{name:'倍率',test:(s:string)=>s.endsWith('_Coefficient')},{name:'最终加值',test:(s:string)=>s.endsWith('_BaseOuter')}]" :key="group.name">
        <h3 v-if="detail.sources.some(b=>group.test(b.stat))" class="source-group">{{ group.name }}</h3>
        <div v-for="(b,i) in detail.sources.filter(b=>group.test(b.stat))" :key="i" class="source-row">
          <img v-if="sourceIcon(b.source,detail.key)" :src="sourceIcon(b.source,detail.key)" alt="">
          {{ b.source }} <span>{{ b.stat.endsWith('_Coefficient')?'倍率':b.stat.endsWith('_BaseOuter')?'最终加值':'固定值' }} {{ bonusText(b.stat,b.amount) }}</span>
        </div>
        </template>
        <RememberedDetails name="stat-formula" class="stat-formula"><summary><Calculator :size="15"/>计算公式</summary>
        <div v-if="detail.coefficient!==detail.uncapped">倍率限制 {{ detail.uncapped/100 }}% → {{ detail.coefficient/100 }}%</div>
        <div>四舍五入〔({{ detail.raw }} + {{ detail.flat }}) × {{ (10000+detail.coefficient)/10000 }}〕 + {{ detail.outer }} = {{ detail.result }}</div>
        <div v-if="detail.result!==detail.total">上下限修正 → {{ detail.total }}</div>
        <div v-if="detail.percent">({{ detail.total }} + {{ detail.offset }}) ÷ 100 = {{ detail.value }}</div>
        </RememberedDetails>
      </template><span v-else>不适用</span>
    </details>
    <RememberedDetails name="equipment-contributions" class="stat-info"><summary><Layers :size="18"/>装备与固有武器贡献</summary>
      <div v-if="!panel.rank && !panel.slots.some(s=>s.item)">未装备</div>
      <div v-for="(b,i) in panel.bonuses.filter(b=>/^(装备|固有武器)/.test(b.source))" :key="i" class="source-row">
        <img v-if="sourceIcon(b.source,b.stat)" :src="sourceIcon(b.source,b.stat)" alt="">
        {{ b.source }} <span>{{ names[b.stat.split('_')[0]] }} {{ bonusText(b.stat,b.amount) }}</span>
      </div>
    </RememberedDetails>
    <RememberedDetails name="derived-stats" class="stat-info"><summary><Calculator :size="18"/>衍生值与支援</summary>
      <div>防御减伤（无穿透） {{ pct(derivedStats.reduction) }} · 稳定伤害下限 {{ pct(derivedStats.minimum) }}</div>
      <label>目标暴击抵抗 <input type="number" min="0" v-model.number="resistance"> 暴击率 {{ pct(derivedStats.chance) }}</label>
      <div v-if="panel.support.length">提供给前排（向下取整）
        <div v-for="r in panel.support" :key="r.key">{{ names[r.key] }} × {{ r.rate*100 }}% → +{{ r.amount }}</div>
      </div>
    </RememberedDetails>
    <RememberedDetails name="stat-comparison" class="stat-info"><summary><GitCompare :size="18"/>养成前后对比</summary>
      <button class="action primary" :disabled="simulating" @click="$emit('capture')"><Camera :size="15"/>保存当前快照</button>
      <button v-if="before" class="action" :disabled="simulating" @click="$emit('restore')"><Undo2 :size="15"/>恢复快照</button>
      <div v-if="!before">暂无快照</div>
      <div v-if="before && !differences.length">属性无变化</div>
      <div v-for="d in differences" :key="d.key" class="stat-delta"><span>{{ names[d.key] }}</span><span>{{ d.old }} → {{ d.value }}</span><b :class="{down:d.change.startsWith('-')}">{{ d.change }}{{ d.ratio }}</b></div>
    </RememberedDetails>
  </section>
</template>
