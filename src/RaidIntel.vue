<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, Globe2 } from 'lucide-vue-next'
import { raidSkills, skillDescription, type RaidBossData, type RaidUnitData } from './raid-data'
import { raidRecommendations, recommendationRegionLabel } from './raid-recommendation-data'

const props = defineProps<{
  raid:RaidBossData, armor:string, attack:string, level:number, levels:string[], tab:number, skill:number, region:string
}>()
const emit = defineEmits<{inspect:[i:number],navigate:[tab:number],region:[region:string]}>()
const skillImages = import.meta.glob<string>('../images/skill/raid/*.webp', { eager:true, import:'default' })
const studentIcons = import.meta.glob<string>('../images/student/icon/*.webp', { eager:true, import:'default' })
const skills = computed(() => (props.raid.difficulties[props.level]?.skillIds ?? [])
  .map(id => ({ id, ...raidSkills[id] }))
  .filter(skill => skill.name))
const selectedSkill = computed(() => skills.value[props.skill] ?? skills.value[0])
const skillImage = (icon: string) => skillImages[`../images/skill/raid/${icon}.webp`]
const studentIcon = (id: number) => studentIcons[`../images/student/icon/${id}.webp`]
const availableRegions = computed(() => raidRecommendations.policy.regions.filter(region =>
  raidRecommendations.recommendations.some(item => (item as { region?:string }).region === region.id),
))
const skillTypeNames: Record<string,string> = {
  Ex:'EX技能', Normal:'普通技能', Public:'公开技能', Passive:'被动技能', ExtraPassive:'额外被动',
}
const compare = ref(props.level ? props.level-1 : Math.min(1, props.levels.length-1))
watch(() => [props.raid.devName,props.level,props.levels.length], () => {
  compare.value = props.level ? props.level-1 : Math.min(1,props.levels.length-1)
})
const recommendation = computed(() => raidRecommendations.recommendations
  .find((item) => (item as { raidDevName?: string }).raidDevName === props.raid.devName
    && (item as { region?: string }).region === props.region) as
  { region:string; season:string; students?:{ studentId:number; name?:string; usageRate:number; appearances:number }[]; lineups?:{ rank:number; count?:number; members:{studentId:number; name?:string; assist:boolean}[] }[] } | undefined)
const recommendationMeta = computed(() => raidRecommendations.seasons.find(item =>
  (item as { raidDevName?: string }).raidDevName === props.raid.devName
  && (item as { region?: string }).region === props.region,
) as { rankRange?:string; sampleSize?:number; sourceIds?:string[] } | undefined)
const maxUsageRate = computed(() => Math.max(0, ...(recommendation.value?.students ?? []).map(student => student.usageRate)))
const usageWidth = (rate: number) => `${maxUsageRate.value ? Math.max(0, rate / maxUsageRate.value * 100) : 0}%`
const hasOtherRegionRecommendation = computed(() => raidRecommendations.recommendations.some(item =>
  (item as { raidDevName?:string; region?:string }).raidDevName === props.raid.devName
  && (item as { region?:string }).region !== props.region,
))
function selectRegion(event: Event) {
  emit('region', (event.target as HTMLSelectElement).value)
}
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
      <div class="recommendation-toolbar">
        <div v-if="recommendation" class="recommendation-meta">
          <span>{{recommendationRegionLabel(recommendation.region)}} · {{recommendation.season}}</span>
          <span>{{recommendationMeta?.rankRange ?? '排名范围未提供'}}</span>
          <span>样本 {{recommendationMeta?.sampleSize?.toLocaleString('zh-CN') ?? '—'}}</span>
        </div>
        <div v-else class="recommendation-meta recommendation-empty-meta">
          <span>{{recommendationRegionLabel(region)}} · 当前 Boss 暂无该服快照</span>
        </div>
        <label class="server-switch">
          <Globe2 aria-hidden="true"/>
          <span class="server-caption">服务器</span>
          <select :value="region" aria-label="切换服务器" @change="selectRegion">
            <option v-for="item in availableRegions" :key="item.id" :value="item.id">{{item.label}}</option>
          </select>
          <ChevronDown class="server-chevron" aria-hidden="true"/>
        </label>
      </div>
      <template v-if="recommendation && tab===4">
        <h4>推荐学生</h4>
        <div class="recommendation-list">
          <article v-for="(student,index) in recommendation.students ?? []" :key="`${student.studentId}-${index}`" class="student-recommendation">
            <b class="student-rank">{{index + 1}}</b>
            <a class="student-link" :href="`#/students/${student.studentId}`" :aria-label="`查看第 ${index + 1} 位推荐学生图鉴`">
              <img :src="studentIcon(student.studentId)" alt="" loading="lazy">
            </a>
            <div class="usage">
              <div><span>使用率</span><strong>{{(student.usageRate * 100).toFixed(2)}}%</strong></div>
              <span class="usage-track" aria-hidden="true"><i :style="{width:usageWidth(student.usageRate)}"></i></span>
            </div>
          </article>
        </div>
      </template>
      <template v-else-if="recommendation && tab===5">
        <h4>推荐阵容</h4>
        <div class="lineup-list">
          <article v-for="(lineup,index) in recommendation.lineups ?? []" :key="`${lineup.rank}-${index}`" class="lineup-card">
            <div class="lineup-heading">
              <b>第 {{lineup.rank}} 名</b>
              <span>出现 <strong>{{lineup.count?.toLocaleString('zh-CN') ?? '—'}}</strong> 次</span>
            </div>
            <div class="lineup-members">
              <div v-for="(member,memberIndex) in lineup.members" :key="`${member.studentId}-${memberIndex}`" class="lineup-member">
                <a :href="`#/students/${member.studentId}`" :title="member.name ?? `学生 ${member.studentId}`">
                  <img :src="studentIcon(member.studentId)" :alt="member.name ?? `学生 ${member.studentId}`" loading="lazy">
                </a>
                <span v-if="member.assist" class="assist-label">借用</span>
              </div>
            </div>
          </article>
        </div>
      </template>
      <p v-else class="empty-recommendation">
        当前{{recommendationRegionLabel(region)}}没有该 Boss 的{{tab===4?'推荐学生':'推荐阵容'}}记录。
        <template v-if="hasOtherRegionRecommendation">该 Boss 在其他服务器有数据，可切换服务器查看。</template>
        <template v-else>目前没有可用的服务器快照。</template>
      </p>
    </template>
  </div>
</template>

<style scoped>
.intel-body { container-type:inline-size; font-size:15px; line-height:1.7; color:#dceaf4; padding-bottom:18px }
h4 { margin:26px 0 12px; color:#f4fbff; font-size:16px; border-left:3px solid var(--accent); padding:3px 0 3px 10px }
p { margin:10px 0 }
.features,.skills,.members { display:flex; gap:8px; flex-wrap:wrap; margin-top:14px }
.recommendation-toolbar { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:stretch; gap:10px; margin:16px 0 20px }
.recommendation-meta { display:flex; align-content:center; flex-wrap:wrap; gap:8px 18px; min-height:48px; margin:0; padding:10px 13px; border-left:2px solid var(--accent); background:#123047a8; color:#c1d9e8; font-size:13px }
.recommendation-empty-meta { color:#c5d9e7 }
.server-switch { display:flex; align-items:center; gap:7px; min-height:48px; padding:0 11px; border:1px solid #70d9f052; border-radius:6px; background:#12364d; color:#e8f6ff; cursor:pointer; transition:background-color .2s,border-color .2s }
.server-switch:hover { border-color:#70e2ff; background:#17435c }
.server-switch:focus-within { outline:2px solid #72e6ff; outline-offset:2px }
.server-switch svg { width:16px; height:16px; flex:none; color:#7ce3f5 }
.server-switch .server-caption { color:#adc9d9; font-size:12px }
.server-switch select { width:auto; height:auto; min-width:66px; margin:0; padding:0 15px 0 0; border:0; border-radius:0; appearance:none; background:transparent; color:#f4fbff; font:inherit; font-size:13px; font-weight:600; line-height:1.3; cursor:pointer }
.server-switch .server-chevron { width:13px; height:13px; margin-left:-14px; pointer-events:none }
.recommendation-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:8px }
.student-recommendation { display:grid; grid-template-columns:28px 64px minmax(0,1fr); align-items:center; gap:12px; min-width:0; padding:10px 12px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294080 }
.student-rank { color:#70e2ff; font-variant-numeric:tabular-nums }
.student-link { display:block; width:64px; max-width:none; padding:0; overflow:hidden; border:1px solid #79ccfa52; border-radius:6px; background:#183850; aspect-ratio:1 }
.student-link img { display:block; width:100%; height:100%; object-fit:cover }
.usage { display:grid; gap:7px; min-width:0; color:#c9dce9; font-size:13px }
.usage > div { display:flex; justify-content:space-between; gap:8px }
.usage strong { color:#f1fbff; font-variant-numeric:tabular-nums }
.usage-track { display:block; height:5px; overflow:hidden; border-radius:3px; background:#52718466 }
.usage-track i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#24a9d7,#75e4f5) }
.lineup-list { display:grid; gap:8px }
.lineup-card { display:grid; gap:12px; padding:12px 14px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294080 }
.lineup-heading { display:flex; justify-content:space-between; align-items:baseline; gap:12px; color:#bcd4e3; font-size:13px }
.lineup-heading b { color:#70e2ff }
.lineup-heading strong { color:#effaff; font-variant-numeric:tabular-nums }
.lineup-members { display:flex; flex-wrap:wrap; gap:10px }
.lineup-member { position:relative }
.lineup-member a { display:block; width:56px; max-width:none; aspect-ratio:1; padding:0; overflow:hidden; border:1px solid #79ccfa52; border-radius:6px; background:#183850 }
.lineup-member img { display:block; width:100%; height:100%; object-fit:cover }
.assist-label { position:absolute; right:-5px; bottom:-5px; padding:1px 5px; border:1px solid #bcefff88; border-radius:3px; background:#125174; color:#e8fbff; font-size:10px; line-height:1.4 }
.empty-recommendation { padding:14px; border:1px dashed #79ccfa50; border-radius:6px; color:#a9c8db }
button,a { display:flex; align-items:center; gap:6px; border:1px solid #6ad9ff42; box-shadow:none; background:#58a9db12; border-radius:6px; color:#c5f4ff; padding:8px; font:inherit; transition:background-color .2s,border-color .2s,color .2s }
button:hover,a:hover,button[aria-pressed=true] { background:#1687b938; border-color:#62dcff; color:white }
button:focus-visible,a:focus-visible,select:focus-visible { outline:2px solid #72e6ff; outline-offset:2px }
svg { width:15px; height:15px }
.overview-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:18px 0 4px }
.overview-stats div { display:grid; gap:5px; min-width:0; padding:12px; border:1px solid #79ccfa3d; border-radius:6px; background:linear-gradient(145deg,#14364e,#0b263b) }
.overview-stats small { color:#bed3e0; font-size:13px }
.overview-stats b { color:#effaff; font-size:15px; overflow-wrap:anywhere }
.unit-summary { padding:12px 14px; border:1px solid #79ccfa3d; border-radius:6px; background:#102d43 }
.unit-summary + .unit-summary { margin-top:8px }
.unit-summary > b { color:#effaff }
.skills { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px }
.skills button { min-width:0; min-height:88px; flex-direction:column; justify-content:flex-start; text-align:center; font-size:13px; border-radius:6px; padding:10px 8px }
.skills img { width:44px; height:44px; object-fit:contain }
.skill-description { white-space:pre-line; overflow-wrap:anywhere; color:#e2edf5; font-size:15px; line-height:1.85; padding:14px 16px; border-left:2px solid #67d9f0; background:#102d43 }
.skill-meta { grid-template-columns:1fr auto; padding:12px 14px; border:1px solid #79ccfa30; border-radius:6px; background:#0b294080 }
.skill-brief { padding:10px 0; border-bottom:1px solid #79ccfa26 }
.skill-brief > b { color:#f4fbff }
.phase { display:grid; grid-template-columns:72px 104px minmax(0,1fr); align-items:start; gap:8px; padding:12px 10px; border-bottom:1px solid #79ccfa26; background:#0d294080 }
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
  .student-recommendation { grid-template-columns:24px 56px minmax(0,1fr); gap:9px; padding:9px }
  .student-link { width:56px }
  .lineup-member a { width:48px }
  .recommendation-meta { gap:6px 12px }
}
@container (max-width:420px) {
  .recommendation-toolbar { gap:7px }
  .recommendation-meta { padding:8px 9px; gap:5px 9px; font-size:12px }
  .server-switch { gap:5px; min-height:44px; padding:0 8px }
  .server-switch .server-caption { display:none }
  .server-switch select { min-width:60px; font-size:12px }
}
</style>
