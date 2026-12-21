<script setup lang="ts">
import { computed,ref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import { encounters, skillIcon, lineup } from './raid-preview'

const props = defineProps<{
  boss:string, armor:string, attack:string, level:number, levels:string[], tab:number, skill:number
}>()
defineEmits<{inspect:[i:number],navigate:[tab:number]}>()
const [prefix,first,second,third,trait,tactic] = encounters[props.boss]
const skills = [first,second,third]
const compare = ref(props.level ? props.level-1 : 1)
const safe = ref(false)
const team = computed(()=>lineup(props.armor,safe.value))
const phases = [
  ['03:00','开场','确认站位，积攒技能费用。'],
  ['02:20','第一阶段',tactic],
  ['01:15','第二阶段','预留治疗，等增益覆盖主力后集中输出。'],
]
const extra = props.level >= 5 ? `攻击转为${props.attack}，第二阶段追加一次范围攻击。` : '普通攻击属性，第二阶段不追加范围攻击。'
const stats = [
  ['基础属性','生命值', [80000,250000,600000,1200000,6000000,18000000,25000000,40000000]],
  ['基础属性','攻击力',[350,550,820,1300,2400,3900,5300,6800]],
  ['防御属性','防御力',[400,700,950,1200,2200,3500,5000,7000]],
  ['防御属性','暴击抵抗',[20,40,60,80,100,120,140,160]],
  ['战斗参数','命中值',[300,350,400,450,500,550,600,650]],
  ['战斗参数','闪避值',[30,40,50,60,70,80,90,100]],
] as const
const effects = ['向前方直线范围发动攻击。','锁定前排，对目标周围造成范围伤害。','蓄力后攻击全队，施放前可提前治疗。']
</script>

<template>
  <div class="intel-body">
    <template v-if="tab===0">
      <div class="features">
        <button @click="$emit('navigate',3)">{{trait}}<ChevronRight/></button>
        <button @click="$emit('navigate',1)">{{armor}} · {{attack}}攻击<ChevronRight/></button>
      </div>
      <p>{{tactic}}</p>
      <h4>技能一览</h4>
      <div class="skills">
        <button v-for="(name,i) in skills" :key="name" @click="$emit('inspect',i)">
          <img :src="skillIcon(prefix,i)" alt="">{{name}}
        </button>
      </div>
      <h4>阶段与关键时间</h4>
      <div v-for="[time,phase,text] in phases" :key="time" class="phase">
        <time>{{time}}</time><b>{{phase}}</b><span>{{text}}</span>
      </div>
      <h4>难度变化与注意事项</h4>
      <p>{{extra}}</p>
    </template>
    <template v-else-if="tab===1">
      <label class="comparison">对比难度
        <select v-model="compare">
          <option v-for="(name,i) in levels" :key="name" :value="i" :disabled="level===i">{{name}}</option>
        </select>
      </label>
      <table class="stat-grid">
        <thead><tr><th>属性</th><th>{{levels[level]}}</th><th>{{levels[compare]}}</th></tr></thead>
        <tbody v-for="group in ['基础属性','防御属性','战斗参数']" :key="group">
          <tr><th colspan="3">{{group}}</th></tr>
          <tr v-for="[,name,values] in stats.filter(row=>row[0]===group)" :key="name">
            <td>{{name}}</td><td>{{values[level].toLocaleString()}}</td><td>{{values[compare].toLocaleString()}}</td>
          </tr>
        </tbody>
      </table>
    </template>
    <template v-else-if="tab===2">
      <div class="skills">
        <button v-for="(name,i) in skills" :key="name" :aria-pressed="skill===i" @click="$emit('inspect',i)">
          <img :src="skillIcon(prefix,i)" alt="">{{name}}
        </button>
      </div>
      <h4>{{skills[skill]}}</h4>
      <p>{{effects[skill]}}</p>
      <dl>
        <dt>伤害倍率</dt><dd>攻击力的 {{80+level*8+skill*25}}%</dd>
        <dt>攻击属性</dt><dd>{{attack}}</dd>
        <dt>施放间隔</dt><dd>{{[20,35,60][skill]}} 秒</dd>
      </dl>
    </template>
    <template v-else-if="tab===3">
      <h4>{{trait}}</h4><p>{{tactic}}</p>
      <h4>阶段变化</h4>
      <div v-for="[time,phase,text] in phases.slice(1)" :key="time" class="phase">
        <time>{{time}}</time><b>{{phase}}</b><span>{{text}}</span>
      </div>
      <h4>特殊状态 · 易伤</h4>
      <p>第二阶段开始后持续 10 秒，目标受到的伤害提高 {{20+level*2}}%。</p>
      <p>{{extra}}</p>
    </template>
    <template v-else>
      <div v-if="tab===5" class="features">
        <button :aria-pressed="!safe" @click="safe=false">爆发阵容</button>
        <button :aria-pressed="safe" @click="safe=true">生存阵容</button>
      </div>
      <p v-if="tab===5">{{safe?'心奈和芹娜分担治疗，小玉覆盖主力输出。':`亚子和日鞠的增益集中给${team[1].name}，再释放输出技能。`}}</p>
      <template v-for="(group,i) in ['突击','支援']" :key="group">
        <h4>{{group}}</h4>
        <div class="members">
          <a v-for="(student,j) in (i ? team.slice(4) : team.slice(0,4))" :key="student.id" :href="`#/students/${student.id}`">
            <img :src="student.image" alt="">
            <b>{{tab===5 ? `${j+1} · ` : ''}}{{student.name}}</b>
            <span>{{student.role}}</span>
          </a>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.intel-body { container-type:inline-size; font-size:14px; line-height:1.65; color:#d4e7f5; padding-bottom:18px }
h4 { margin:24px 0 11px; color:#f4fbff; font-size:15px; border-left:3px solid var(--accent); padding:2px 0 2px 10px }
p { margin:10px 0 }
.features,.skills,.members { display:flex; gap:8px; flex-wrap:wrap; margin-top:14px }
button,a { display:flex; align-items:center; gap:6px; border:1px solid #6ad9ff42; box-shadow:none; background:#58a9db12; border-radius:6px; color:#c5f4ff; padding:8px; font:inherit; transition:background-color .2s,border-color .2s,color .2s }
button:hover,a:hover,button[aria-pressed=true] { background:#1687b938; border-color:#62dcff; color:white }
button:focus-visible,a:focus-visible,select:focus-visible { outline:2px solid #72e6ff; outline-offset:2px }
svg { width:15px; height:15px }
.skills { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px }
.skills button { min-width:0; min-height:88px; flex-direction:column; justify-content:flex-start; text-align:center; font-size:13px; border-radius:6px; padding:10px 8px }
.skills img { width:44px; height:44px; object-fit:contain }
.phase { display:grid; grid-template-columns:72px 104px minmax(0,1fr); align-items:start; gap:8px; padding:10px 0; border-bottom:1px solid #79ccfa26 }
.phase time { display:inline-flex; align-items:center; justify-content:center; min-height:27px; padding:0 6px; border:1px solid #58c6e938; border-radius:6px; background:#0b2940 }
time,td:not(:first-child),dd { color:#70e2ff; font-variant-numeric:tabular-nums }
.comparison { display:flex; align-items:center; justify-content:space-between; gap:16px; margin:0 0 12px; color:#c5ddeb }
select { background:#112d46; color:white; padding:7px 10px; border:1px solid #59c4e980; border-radius:6px; font:inherit }
.stat-grid { width:100%; border-collapse:collapse; border:1px solid #79ccfa40; text-align:right; font-variant-numeric:tabular-nums }
.stat-grid th,.stat-grid td { padding:9px 10px; border:1px solid #79ccfa35 }
.stat-grid thead th { color:#c8e8f7; background:#0b2941; font-size:12px; font-weight:600 }
.stat-grid tbody th[colspan] { color:#a9d9ed; background:#123451; text-align:left; font-size:12px }
.stat-grid tbody td { background:#0d2438a8 }
.stat-grid tbody tr:nth-child(odd) td { background:#102b42b8 }
.stat-grid th:first-child,.stat-grid td:first-child { text-align:left }
.stat-grid td:first-child { color:#d8e8f2 }
dl { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:18px 0 }
dt { color:#afc8d9 }
dd { text-align:right; margin:0 }
a { flex-direction:column; text-decoration:none; width:calc(25% - 6px); max-width:132px; box-sizing:border-box; overflow:hidden; padding:0 0 8px; gap:2px }
a img { width:100%; aspect-ratio:1; object-fit:cover; object-position:top }
a span { font-size:12px }
@container (max-width:420px) {
  .phase { grid-template-columns:62px minmax(0,1fr); gap:6px }
  .phase span { grid-column:2 }
  .members a { width:calc(50% - 4px); max-width:none }
  .stat-grid { font-size:12px }
  .stat-grid th,.stat-grid td { padding:7px 5px }
  .skills button { min-height:82px; padding:7px 3px; font-size:12px }
  .comparison { font-size:13px }
}
</style>
