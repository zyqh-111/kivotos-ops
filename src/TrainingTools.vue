<script setup lang="ts">
import {computed,ref} from 'vue'
import { buildKey,readTraining,shareSlots } from './student-modes'
import {image,type Student,type Equipment} from './student-data'
import {copyTraining,materials,summonStats} from './training'
import {caps,type calculateStats} from './student-stats'
import LevelControl from './LevelControl.vue'
import MaterialRow from './MaterialRow.vue'
import RememberedDetails from './RememberedDetails.vue'
import { Bookmark, Copy, Trash2, Package, Save } from 'lucide-vue-next'
const statIcons=import.meta.glob<string>('../images/staticon/svg/*.svg',{eager:true,import:'default'})

type Build=Record<string,number>
const props=defineProps<{student:Student;students:Student[];equipment:Equipment[];build:Build;panel:ReturnType<typeof calculateStats>;names:Record<string,string>}>()
const emit=defineEmits<{apply:[build:Build]}>()
const summon=ref(-1)
const unit=computed(()=>summonStats(props.student,props.panel,props.build,summon.value))
const mode=ref('累计')
const from=ref(0)
const to=ref(caps.PotentialMax)
const book=ref(0)
const start=computed(()=>mode.value==='单级'?Math.max(0,to.value-1):mode.value==='累计'?0:Math.min(from.value,to.value))
const bill=computed(()=>materials(props.student.PotentialMaterial,start.value,to.value))
const storageKey=(id:number)=>`student-build-${id}`
const presetsKey=storageKey(props.student.Id)+':presets'
type Saved={name:string;build:Build}
const sets=ref<Saved[]>([])
const message=ref('')
try { sets.value=JSON.parse(localStorage.getItem(presetsKey)??'[]') } catch {}
const name=ref('')
const potential=ref(false)
const alternatives=ref(false)
const origin=ref<number>()
function updateSets(next:Saved[]) {
  try {
    localStorage.setItem(presetsKey,JSON.stringify(next))
    sets.value=next
    name.value=''
    message.value='预设已更新'
  } catch { message.value='预设保存失败' }
}
function copy() {
  const student=props.students.find(s=>s.Id===origin.value)
  if(!student) return
  try {
    const saved=readTraining(student,props.students)
    if(!saved) { message.value='该学生尚无养成存档'; return }
    emit('apply',copyTraining(student,props.student,props.equipment,saved,props.build,potential.value,alternatives.value))
    message.value=`已从${student.Name}导入`
  } catch { message.value='无法读取养成存档' }
}
function sync() {
  try {
    const changes=props.panel.bonds.filter(b=>b.alt.Id!==props.student.Id).map(({alt})=>{
      const key=buildKey(alt.Id)
      const saved=readTraining(alt,props.students)??{}
      for(const {alt:other,lv} of props.panel.bonds) {
        if(other.Id===alt.Id || alt.FavorAlts?.includes(other.Id)) saved[`bond:${other.Id}`]=lv
      }
      return {key,saved:shareSlots(saved,alt,props.students)}
    })
    for(const {key,saved} of changes) localStorage.setItem(key,JSON.stringify(saved))
    message.value=`已同步至 ${changes.length} 个版本`
  } catch { message.value='同步未完成，请检查本地存档' }
}
</script>
<template>
  <section class="training-tools">
    <div v-if="student.Summons.length" class="stat-info">
      <div class="tool-actions">
        <button class="action" :aria-pressed="summon===-1" @click="summon=-1">{{ student.Name }}</button>
        <button v-for="(entry,i) in student.Summons" :key="entry.Id" class="action" :aria-pressed="summon===i" @click="summon=i">{{ summonStats(student,panel,build,i)?.name }}</button>
      </div>
      <template v-if="unit">
        <b>{{ unit.name }} · {{ unit.skill }} Lv.{{ unit.lv }}</b>
        <div class="unit-row"><span>属性</span><span>基础</span><span>固定</span><span>继承</span><span>倍率</span><span>合计</span></div>
        <div v-for="r in unit.rows" :key="r.key" class="unit-row">
          <span>{{ names[r.key] }}</span><span>{{ r.raw }}</span><span>{{ r.flat }}</span><span>{{ r.transfer }}</span><span>{{ r.ratio/100 }}%</span><b>{{ r.total }}</b>
        </div>
        <details v-for="r in unit.rows" :key="`mobile-${r.key}`" class="unit-mobile">
          <summary>{{ names[r.key] }} <b>{{ r.total }}</b></summary>
          基础 {{ r.raw }} · 固定 {{ r.flat }} · 继承 {{ r.transfer }} · 倍率 {{ r.ratio/100 }}%
        </details>
      </template>
    </div>
    <RememberedDetails name="training-presets" class="stat-info">
      <summary><Bookmark :size="18"/>养成预设与复制</summary>
      <div class="tool-actions">
        <input v-model.trim="name" placeholder="预设名称" maxlength="24" aria-label="预设名称">
        <button class="action primary" :disabled="!name || sets.some(v=>v.name===name)" @click="updateSets([...sets,{name,build:{...build}}])"><Save :size="15"/>保存预设</button>
      </div>
      <div v-for="(saved,i) in sets" :key="saved.name" class="tool-actions saved"><strong>{{ saved.name }}</strong>
        <small>Lv.{{ saved.build.studentLevel??1 }} · {{ saved.build.star??student.StarGrade }} 星</small>
        <button class="action" @click="emit('apply',{...saved.build});message='已应用 '+saved.name">应用</button>
        <button class="action" :title="`删除预设 ${saved.name}`" @click="updateSets(sets.filter((_,n)=>n!==i))"><Trash2 :size="15"/></button>
      </div>
      <div class="tool-actions copy-options">
        <img v-if="origin" class="version" :src="image(`student/icon/${origin}.webp`)" alt="">
        <select v-model="origin" aria-label="复制来源"><option disabled :value="undefined">选择来源学生</option>
          <option v-for="s in students.filter(s=>s.Id!==student.Id)" :key="s.Id" :value="s.Id">{{ s.Name }}</option>
        </select>
        <label><input type="checkbox" v-model="potential">能力解放</label>
        <label><input type="checkbox" v-model="alternatives">其他版本好感（顺序对应）</label>
        <button class="action" :disabled="!origin" @click="copy"><Copy :size="15"/>导入养成</button>
      </div>
      <div v-if="panel.bonds.length>1" class="tool-actions">
        <button class="action" @click="sync">同步好感到其他版本</button>
        <img v-for="{alt} in panel.bonds.filter(b=>b.alt.Id!==student.Id)" :key="alt.Id" class="version" :src="image(`student/icon/${alt.Id}.webp`)" :alt="alt.Name" :title="alt.Name">
      </div>
      <output>{{ message }}</output>
    </RememberedDetails>
    <RememberedDetails name="potential-materials" class="stat-info">
      <summary><Package :size="18"/>能力解放材料与信用点</summary>
      <div class="tool-actions">
        <button v-for="(p,i) in panel.potential" :key="p.key" class="action" :aria-pressed="book===i" @click="book=i">
          <img :src="statIcons[`../images/staticon/svg/${p.key}.svg`]" alt="">{{ names[p.key] }}
        </button>
      </div>
      <div class="tool-actions modes">
        <button class="action" v-for="m in ['单级','累计','区间']" :key="m" :aria-pressed="mode===m" @click="mode=m">{{ m }}</button>
      </div>
      <div v-if="mode==='区间'" class="build-row">起始等级<LevelControl label="起始等级" :value="start" :min="0" :max="to" bounds @change="from=$event"/></div>
      <div class="build-row">目标等级<LevelControl label="目标等级" :value="to" :min="0" :max="caps.PotentialMax" bounds @change="to=$event"/></div>
      <div class="bill-total"><b>Lv.{{ start }} → {{ to }}</b><b>信用点 {{ bill.cost.toLocaleString() }}</b></div>
      <MaterialRow :id="[2001,2000,2002][book]" :amount="bill.books"/>
      <MaterialRow v-for="(amount,id) in bill.artifacts" :key="id" :id="id" :amount="amount"/>
    </RememberedDetails>
  </section>
</template>
<style scoped>
.tool-actions { display:flex; align-items:center; flex-wrap:wrap; gap:5px; margin-block:6px; }
.saved strong { flex:1; min-width:60px; }
.saved { border-bottom:1px solid #d4e6ef; }
.unit-row:nth-child(even) { background:#e9f5fb; }
.unit-row { padding:5px; }
.unit-row b { color:#086991; }
.unit-mobile { display:none; }
.copy-options { padding-block:10px; border-block:1px solid #d4e6ef; }
.tool-actions img.version { width:32px; height:32px; border-radius:50%; filter:none; }
@container (max-width:520px) {
  .training-tools .unit-row { display:none; }
  .unit-mobile { display:block; border-bottom:1px solid #d4e6ef; }
  .unit-mobile b { margin-left:auto; }
  .unit-mobile summary::after { margin-left:5px; }
}
.tool-actions [aria-pressed=true] { color:white; background:#176490; }
.tool-actions img { width:18px; height:18px; vertical-align:middle; margin-right:4px; filter:brightness(0) saturate(100%); }
[aria-pressed=true] img { filter:brightness(0) invert(1); }
.modes { gap:0; }
.modes button { border-radius:0; min-width:60px; }
.bill-total { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; background:#e0eff7; color:#194e70; padding:9px; margin:8px 0; }
.tool-actions input:not([type=checkbox]),.tool-actions select { max-width:100%; border:1px solid #acd0e5; border-radius:4px; padding:6px; color:inherit; }
.unit-row { display:grid; grid-template-columns:1.7fr repeat(5,minmax(0,1fr)); text-align:right; font-variant-numeric:tabular-nums; border-bottom:1px solid #bed7e580; }
.unit-row span:first-child { text-align:left; }
</style>
