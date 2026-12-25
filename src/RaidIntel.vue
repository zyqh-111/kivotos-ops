<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import { raidSkills, skillDescription, type RaidBossData, type RaidUnitData } from './raid-data'
import { raidRecommendations, recommendationRegionLabel, recommendationSourceLabel } from './raid-recommendation-data'

const props = defineProps<{
  raid:RaidBossData, armor:string, attack:string, level:number, levels:string[], tab:number, skill:number
}>()
defineEmits<{inspect:[i:number],navigate:[tab:number]}>()
const skillImages = import.meta.glob<string>('../images/skill/raid/*.webp', { eager:true, import:'default' })
const skills = computed(() => (props.raid.difficulties[props.level]?.skillIds ?? [])
  .map(id => ({ id, ...raidSkills[id] }))
  .filter(skill => skill.name))
const selectedSkill = computed(() => skills.value[props.skill] ?? skills.value[0])
const skillImage = (icon: string) => skillImages[`../images/skill/raid/${icon}.webp`]
const skillTypeNames: Record<string,string> = {
  Ex:'EX技能', Normal:'普通技能', Public:'公开技能', Passive:'被动技能', ExtraPassive:'额外被动',
}
const compare = ref(props.level ? props.level-1 : Math.min(1, props.levels.length-1))
watch(() => [props.raid.devName,props.level,props.levels.length], () => {
  compare.value = props.level ? props.level-1 : Math.min(1,props.levels.length-1)
})
const recommendation = computed(() => raidRecommendations.recommendations
  .find((item) => (item as { raidDevName?: string }).raidDevName === props.raid.devName
    && (item as { region?: string }).region === raidRecommendations.policy.defaultRegion) as
  { region:string; season:string; students?:{ studentId:number; name?:string; usageRate:number; appearances:number }[]; lineups?:{ rank:number; count?:number; members:{studentId:number; name?:string; assist:boolean}[] }[] } | undefined)
const recommendationMeta = computed(() => raidRecommendations.seasons.find(item =>
  (item as { raidDevName?: string }).raidDevName === props.raid.devName
  && (item as { region?: string }).region === raidRecommendations.policy.defaultRegion,
) as { rankRange?:string; sampleSize?:number; sourceIds?:string[] } | undefined)
const availableRecommendationBosses = computed(() => raidRecommendations.recommendations
  .map(item => (item as { raidDevName?: string }).raidDevName)
  .filter(Boolean)
  .join('、'))
const statFields = [
  { key:'maxHp', label:'生命值' },
  { key:'attackPower', label:'攻击力' },
  { key:'defensePower', label:'防御力' },
  { key:'accuracy', label:'命中值' },
  { key:'dodge', label:'闪避值' },
  { key:'critical', label:'暴击值' },
  { key:'criticalResist', label:'暴击抵抗' },
  { key:'groggyGauge', label:'虚弱计量槽' },
] as const
const currentUnits = computed(() => props.raid.difficulties[props.level]?.units ?? [])
const comparisonUnits = computed(() => props.raid.difficulties[compare.value]?.units ?? [])
const unitPairs = computed(() => Array.from(
  { length:Math.max(currentUnits.value.length,comparisonUnits.value.length) },
  (_,index) => ({ current:currentUnits.value[index], comparison:comparisonUnits.value[index] }),
))
const phaseRows = computed(() => currentUnits.value.flatMap(unit =>
  unit.phases.map(phase => ({ unit, phase })),
))
const battleDuration = computed(() => props.raid.battleDuration[props.level])
function formatValue(value: number | undefined) {
  return value === undefined ? '—' : value.toLocaleString('zh-CN')
}
function unitValue(unit: RaidUnitData | undefined, key: string) {
  return (unit as unknown as Record<string,number | undefined> | undefined)?.[key]
}
function phaseDescription(phase: RaidUnitData['phases'][number]) {
  if (phase.Trigger === 'HPUnder') return `生命值低于 ${formatValue(phase.Argument)} 时`
  return `${phase.Trigger} · ${formatValue(phase.Argument)}`
}
</script>

<template>
  <div class="intel-body">
    <template v-if="tab===0">
      <div class="features">
        <button @click="$emit('navigate',3)">阶段条件 · {{phaseRows.length}}<ChevronRight/></button>
        <button @click="$emit('navigate',1)">{{armor}} · {{attack}}攻击<ChevronRight/></button>
      </div>
      <div class="overview-stats">
        <div><small>Boss单位</small><b>{{currentUnits.length}}</b></div>
        <div><small>技能</small><b>{{skills.length}}</b></div>
        <div><small>战斗时限</small><b>{{battleDuration ? `${battleDuration} 秒` : '—'}}</b></div>
      </div>
      <h4>Boss 单位属性</h4>
      <div v-for="unit in currentUnits" :key="unit.id" class="unit-summary">
        <b>{{unit.name}}</b>
        <dl>
          <dt>生命值</dt><dd>{{formatValue(unit.maxHp)}}</dd>
          <dt>攻击力</dt><dd>{{formatValue(unit.attackPower)}}</dd>
          <dt>防御力</dt><dd>{{formatValue(unit.defensePower)}}</dd>
        </dl>
      </div>
      <h4>技能一览</h4>
      <div class="skills">
        <button v-for="(item,i) in skills" :key="item.id" @click="$emit('inspect',i)">
          <img :src="skillImage(item.icon)" alt="">{{item.name}}
        </button>
      </div>
      <h4>血量阶段触发</h4>
      <div v-if="phaseRows.length" v-for="{unit,phase} in phaseRows" :key="`${unit.id}-${phase.Phase}`" class="phase">
        <time>阶段 {{phase.Phase}}</time><b>{{unit.name}}</b><span>{{phaseDescription(phase)}}</span>
      </div>
      <p v-else>当前难度数据未记录自动阶段切换条件。</p>
    </template>
    <template v-else-if="tab===1">
      <label class="comparison">对比难度
        <select v-model="compare">
          <option v-for="(name,i) in levels" :key="name" :value="i" :disabled="level===i">{{name}}</option>
        </select>
      </label>
      <table class="stat-grid">
        <thead><tr><th>Boss单位 / 属性</th><th>{{levels[level]}}</th><th>{{levels[compare]}}</th></tr></thead>
        <tbody v-for="(pair,index) in unitPairs" :key="pair.current?.id ?? pair.comparison?.id ?? index">
          <tr><th colspan="3">{{pair.current?.name ?? pair.comparison?.name ?? `Boss ${index+1}`}}</th></tr>
          <tr v-for="field in statFields" :key="field.key">
            <td>{{field.label}}</td>
            <td>{{formatValue(unitValue(pair.current,field.key))}}</td>
            <td>{{formatValue(unitValue(pair.comparison,field.key))}}</td>
          </tr>
        </tbody>
      </table>
    </template>
    <template v-else-if="tab===2">
      <div class="skills">
        <button v-for="(item,i) in skills" :key="item.id" :aria-pressed="skill===i" @click="$emit('inspect',i)">
          <img :src="skillImage(item.icon)" alt="">{{item.name}}
        </button>
      </div>
      <template v-if="selectedSkill">
        <h4>{{selectedSkill.name}}</h4>
        <p class="skill-description">{{skillDescription(selectedSkill.description)}}</p>
        <dl class="skill-meta">
          <dt>技能类型</dt><dd>{{skillTypeNames[selectedSkill.type] ?? selectedSkill.type}}</dd>
          <template v-if="selectedSkill.cost !== null"><dt>虚弱量</dt><dd>{{selectedSkill.cost}}</dd></template>
        </dl>
      </template>
      <p v-else>当前难度没有可显示的技能数据。</p>
    </template>
    <template v-else-if="tab===3">
      <h4>血量阶段触发</h4>
      <div v-if="phaseRows.length" v-for="{unit,phase} in phaseRows" :key="`${unit.id}-${phase.Phase}`" class="phase">
        <time>阶段 {{phase.Phase}}</time><b>{{unit.name}}</b><span>{{phaseDescription(phase)}}</span>
      </div>
      <p v-else>当前难度数据未记录自动阶段切换条件。</p>
      <h4>本难度技能</h4>
      <div v-for="item in skills" :key="item.id" class="skill-brief">
        <b>{{item.name}}</b>
        <p class="skill-description">{{skillDescription(item.description)}}</p>
      </div>
    </template>
    <template v-else>
      <div v-if="recommendation" class="recommendation-meta">
        <span>{{recommendationRegionLabel(recommendation.region)}} · {{recommendation.season}}</span>
        <span>{{recommendationMeta?.rankRange ?? '排名范围未提供'}}</span>
        <span>样本 {{recommendationMeta?.sampleSize?.toLocaleString('zh-CN') ?? '—'}}</span>
        <span>{{(recommendationMeta?.sourceIds ?? []).map(recommendationSourceLabel).join('、') || '来源未提供'}}</span>
        <a class="recommendation-source" href="https://arona.icu/raidRank" target="_blank" rel="noreferrer">数据来源：arona.icu 总力战档线</a>
      </div>
      <template v-if="recommendation && tab===4">
        <h4>推荐学生</h4>
        <div class="recommendation-list">
          <div v-for="(student,index) in recommendation.students ?? []" :key="`${student.studentId}-${index}`">
            <b>{{index + 1}}</b>
            <a :href="`#/students/${student.studentId}`">{{student.name ?? `学生 ${student.studentId}`}}</a>
            <span>使用率 {{(student.usageRate * 100).toFixed(2)}}% · 出场 {{student.appearances.toLocaleString('zh-CN')}} 次</span>
          </div>
        </div>
      </template>
      <template v-else-if="recommendation && tab===5">
        <h4>推荐阵容</h4>
        <div class="lineup-list">
          <div v-for="(lineup,index) in recommendation.lineups ?? []" :key="`${lineup.rank}-${index}`">
            <b>第 {{lineup.rank}} 名</b>
            <span>{{lineup.members.map(member => `${member.name ?? `学生 ${member.studentId}`}${member.assist ? '（借用）' : ''}`).join(' · ')}} · 出现 {{lineup.count?.toLocaleString('zh-CN') ?? '—'}} 次</span>
          </div>
        </div>
      </template>
      <p v-else class="empty-recommendation">
        暂无可靠数据。当前快照没有{{tab===4?'推荐学生':'推荐阵容'}}记录。
        <template v-if="availableRecommendationBosses">已接入：{{availableRecommendationBosses}}；当前 Boss 需要单独的 arona 快照。</template>
        <template v-else>请先生成 arona.icu 的总力战数据快照。</template>
      </p>
    </template>
  </div>
</template>

<style scoped>
.intel-body { container-type:inline-size; font-size:14px; line-height:1.65; color:#d4e7f5; padding-bottom:18px }
h4 { margin:24px 0 11px; color:#f4fbff; font-size:15px; border-left:3px solid var(--accent); padding:2px 0 2px 10px }
p { margin:10px 0 }
.features,.skills,.members { display:flex; gap:8px; flex-wrap:wrap; margin-top:14px }
.recommendation-meta { display:flex; flex-wrap:wrap; gap:6px 12px; margin:14px 0; color:#a9c8db; font-size:12px }
.recommendation-source { display:inline; width:auto; max-width:none; padding:0; border:0; background:none; color:#70e2ff; text-decoration:underline }
.recommendation-list { display:grid; gap:6px }
.recommendation-list div { display:grid; grid-template-columns:28px minmax(0,1fr); gap:8px; padding:8px 10px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294050 }
.recommendation-list b { color:#70e2ff }
.lineup-list { display:grid; gap:8px }
.lineup-list div { display:grid; gap:4px; padding:10px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294050 }
.lineup-list b { color:#70e2ff; font-size:12px }
.empty-recommendation { padding:14px; border:1px dashed #79ccfa50; border-radius:6px; color:#a9c8db }
button,a { display:flex; align-items:center; gap:6px; border:1px solid #6ad9ff42; box-shadow:none; background:#58a9db12; border-radius:6px; color:#c5f4ff; padding:8px; font:inherit; transition:background-color .2s,border-color .2s,color .2s }
button:hover,a:hover,button[aria-pressed=true] { background:#1687b938; border-color:#62dcff; color:white }
button:focus-visible,a:focus-visible,select:focus-visible { outline:2px solid #72e6ff; outline-offset:2px }
svg { width:15px; height:15px }
.overview-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:18px 0 4px }
.overview-stats div { display:grid; gap:4px; min-width:0; padding:10px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294080 }
.overview-stats small { color:#a9c8db; font-size:12px }
.overview-stats b { color:#effaff; font-size:15px; overflow-wrap:anywhere }
.unit-summary { padding:10px 12px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294050 }
.unit-summary + .unit-summary { margin-top:8px }
.unit-summary > b { color:#effaff }
.skills { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px }
.skills button { min-width:0; min-height:88px; flex-direction:column; justify-content:flex-start; text-align:center; font-size:13px; border-radius:6px; padding:10px 8px }
.skills img { width:44px; height:44px; object-fit:contain }
.skill-description { white-space:pre-line; overflow-wrap:anywhere }
.skill-meta { grid-template-columns:1fr auto }
.skill-brief { padding:10px 0; border-bottom:1px solid #79ccfa26 }
.skill-brief > b { color:#f4fbff }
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
dl { display:grid; grid-template-columns:1fr auto; gap:8px 12px; margin:16px 0 }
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
  .overview-stats { gap:5px }
  .overview-stats div { padding:8px 6px }
  .overview-stats b { font-size:13px }
}
</style>
