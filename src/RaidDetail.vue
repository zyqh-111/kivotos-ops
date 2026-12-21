<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import RaidIntel from './RaidIntel.vue'
import { ArrowLeft, ChevronUp, ChevronDown, Star, Crosshair, PanelLeftClose, PanelLeftOpen } from 'lucide-vue-next'

type Boss = { name:string, id:string, number:string, image:string, portrait:string, portraitShape:string }
const props = defineProps<{
  boss:Boss, sequence:Boss[], armor:string, shield:string, color:string, starred:boolean,
  route:string, effects:string
}>()
defineEmits<{ favorite:[] }>()
const attacks = import.meta.glob<string>('../筛选/符号/攻击属性-*.svg', { eager:true, import:'default' })
// Preview settings keyed by the atlas IDs, pending the server-specific data source.
const profiles: Record<string,[string,string[],string]> = {
  Binah:['贯穿',['野外','街区'],'#ffac55'], Chesed:['爆发',['室内','野外'],'#59ebff'],
  ShiroKuro:['贯穿',['街区','室内'],'#e2baff'], Hieronymus:['爆发',['室内','街区'],'#ff857c'],
  Kaiten:['贯穿',['野外','街区'],'#ff6554'], Perorodzilla:['神秘',['室内','野外'],'#8acfff'],
  HOD:['神秘',['街区','室内'],'#ffd877'], Goz:['爆发',['室内','野外'],'#ff95cd'],
  Gregorius:['神秘',['室内'],'#ffc38c'], Hovercraft:['贯穿',['野外'],'#65dfff'],
  Kurokage:['神秘',['街区'],'#c499ff'], Geburah:['神秘',['野外'],'#acecff'],
  Yesod:['爆发',['街区'],'#98ffdc'], Drumbarka:['贯穿',['街区'],'#ff9568'],
  Nightmare:['爆发',['室内','街区'],'#ff6587'],
}
const levels = ['NORMAL','HARD','VERY HARD','HARDCORE','EXTREME','INSANE','TORMENT','LUNATIC']
const tabs = ['综合概览','属性数据','技能详情','特殊机制','推荐学生','推荐阵容']
function readState() {
  const params = new URLSearchParams(props.route.split('?')[1] || '')
  return {
    tab: Math.max(0,Math.min(5,Number(params.get('tab') || 0))),
    skill: Math.max(0,Math.min(2,Number(params.get('skill') || 0))),
    level: Math.max(0,Number(params.get('level') || 5)),
    terrain: Math.max(0,Number(params.get('terrain') || 0)),
  }
}
const initial = readState()
const tab = ref(initial.tab)
const skill = ref(initial.skill)
function inspectSkill(i:number) {
  skill.value = i
  tab.value = 2
}
const folded = ref(false)
const level = ref(initial.level)
const terrain = ref(initial.terrain)
const profile = computed(() => profiles[props.boss.id])
const attack = computed(() => level.value < 5 ? '普通' : profile.value[0])
const index = computed(() => props.sequence.indexOf(props.boss))
watch(() => props.boss.id, () => {
  terrain.value = 0
  level.value = Math.min(level.value, props.boss.id === 'Chesed' ? 6 : 7)
})
watch([tab,skill,level,terrain], () => {
  const params = new URLSearchParams(props.route.split('?')[1] || '')
  params.set('tab',String(tab.value))
  params.set('skill',String(skill.value))
  params.set('level',String(level.value))
  params.set('terrain',String(terrain.value))
  const next = `#/raid/${props.boss.id}?${params}`
  if (location.hash !== next) history.replaceState(null,'',next)
})
function navigate(delta:number) {
  const next = props.sequence[index.value + delta]
  if (next) {
    const params = new URLSearchParams()
    params.set('tab',String(tab.value))
    params.set('skill',String(skill.value))
    params.set('level',String(level.value))
    params.set('terrain',String(terrain.value))
    location.replace(`#/raid/${next.id}?${params}`)
  }
}
function back() { location.hash = '/raid' }
function keyboard(e:KeyboardEvent) {
  if (document.querySelector('.drawer') || e.target instanceof HTMLSelectElement) return
  if (e.key === 'Escape') back()
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault()
    navigate(e.key === 'ArrowUp' ? -1 : 1)
  }
}
window.addEventListener('keydown',keyboard)
onUnmounted(() => window.removeEventListener('keydown',keyboard))
</script>

<template>
  <section class="dossier" :class="{folded}" :style="{'--accent':profile[2],'--scene':`url('${boss.image}')`}">
    <div class="bar">
      <button @click="back" title="返回总力战"><ArrowLeft/><span>总力战</span></button>
      <div class="switch">
        <button title="上一个 Boss" :disabled="index<=0" @click="navigate(-1)"><ChevronUp/></button>
        <button title="下一个 Boss" :disabled="index>=sequence.length-1" @click="navigate(1)"><ChevronDown/></button>
      </div>
      <button :aria-pressed="starred" title="收藏 Boss" @click="$emit('favorite')">
        <Star :fill="starred ? '#ffc949' : 'none'"/><span>{{starred?'已收藏':'收藏'}}</span>
      </button>
    </div>
    <div class="body" :class="`effects-${effects}`">
      <div class="subject">
        <div class="name"><h2>{{boss.name}}</h2><b>{{boss.id.toUpperCase()}}</b></div>
        <div class="projection">
          <div class="portrait" :key="boss.id" :style="{'--portrait-ratio':boss.portraitShape==='square'?'1 / 1':'13 / 4'}">
            <img :class="boss.portraitShape" :src="boss.portrait" :alt="boss.name">
            <i v-for="n in 26" :key="n" :style="{'--x':`${(n*37)%100}%`,'--delay':`${-n*.31}s`}"></i>
          </div>
          <div class="fragments" aria-hidden="true">
            <span v-for="n in 42" :key="n" :style="{
              left:`${15+n*37%70}%`, top:`${20+n*23%60}%`,
              '--scatter':`translate(${n*67%260-130}px,${n*53%380-190}px) rotate(${n*17}deg)`
            }"></span>
          </div>
        </div>
        <div class="settings">
          <div><small>攻击属性</small><b :style="{background:({爆发:'#cf3450',贯穿:'#ac7400',神秘:'#147fc5'} as Record<string,string>)[attack] || '#506783'}">
            <Crosshair v-if="attack==='普通'"/><img v-else :src="attacks[`../筛选/符号/攻击属性-${attack}.svg`]" alt="">{{attack}}</b></div>
          <div><small>防御属性</small><b :style="{background:color}"><img :src="shield" alt="">{{armor}}</b></div>
          <label>难度<select v-model="level"><option v-for="(name,i) in levels.slice(0,boss.id==='Chesed'?7:8)" :key="name" :value="i">{{name}}</option></select></label>
          <label>地形<select v-model="terrain"><option v-for="(name,i) in profile[1]" :key="name" :value="i">{{name}}</option></select></label>
        </div>
      </div>
      <div class="intel">
        <div class="tabs">
          <button class="fold" :title="folded?'展开立绘':'收起立绘'" @click="folded=!folded"><PanelLeftOpen v-if="folded"/><PanelLeftClose v-else/></button>
          <button v-for="(name,i) in tabs" :key="name" :aria-pressed="tab===i" @click="tab=i">{{name}}</button>
        </div>
        <div class="readout" :key="boss.id+tab+level+terrain">
          <small>RAID {{boss.number}} &nbsp; / &nbsp; {{boss.id.toUpperCase()}}　·　示例数据</small>
          <h3>{{tabs[tab]}}</h3>
          <div class="summary">{{boss.name}}　 /　{{levels[level]}}　 /　{{profile[1][terrain]}}</div>
          <RaidIntel :boss="boss.id" :armor="armor" :attack="attack" :level="level" :tab="tab"
            :levels="levels.slice(0,boss.id==='Chesed'?7:8)" :skill="skill"
            @inspect="inspectSkill" @navigate="tab=$event"/>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dossier { position:absolute; inset:0; z-index:5; color:white; padding:22px 3% 4vh; display:grid; grid-template-rows:auto minmax(0,1fr); gap:18px; background:#0e2233; isolation:isolate; overflow:hidden }
.dossier::before,.dossier::after { content:''; position:absolute; inset:-20px; z-index:-1; pointer-events:none }
.dossier::before { background:var(--scene) center/cover; filter:blur(22px); opacity:.34 }
.dossier::after { background:linear-gradient(112deg,#091522d9,#07192bd9 58%,#06182be8),repeating-linear-gradient(120deg,transparent 0 56px,#ffffff07 57px 58px) }
.bar,.switch,button,.settings b,.tabs { display:flex; align-items:center; gap:8px }
.bar { justify-content:space-between; position:relative }
.switch { position:absolute; left:50%; transform:translateX(-50%) }
button { padding:8px 12px; border:1px solid #72cde53d; border-radius:6px; font-weight:bold; min-height:38px; transition:background-color .2s,border-color .2s,color .2s }
button:hover { border-color:#74d9ef88; background-color:#163751 }
button:focus-visible,select:focus-visible { outline:2px solid #72e6ff; outline-offset:2px }
button:disabled { opacity:.4; cursor:default }
svg,.settings img { width:19px; height:19px }
.body { display:grid; grid-template-columns:minmax(360px,.95fr) minmax(0,1.5fr); min-height:0; transition:grid-template-columns .3s }
.subject { display:grid; grid-template-rows:auto minmax(0,1fr) auto; text-align:center; padding:3vh 6% 2vh 0; min-width:0 }
.name b,.readout small { color:color-mix(in srgb,var(--accent),white 20%); font:bold italic 14px monospace }
h2 { font-size:34px; line-height:1.15; margin:0 0 8px }
.projection { display:grid; place-items:center; position:relative; transition:transform .45s; min-height:0 }
.portrait { position:absolute; width:min(100%,650px); max-height:76%; aspect-ratio:var(--portrait-ratio); animation:reveal .65s ease-out }
.portrait img { width:100%; height:100%; object-fit:contain; mask-image:none; filter:drop-shadow(0 0 20px color-mix(in srgb,var(--accent),transparent 54%)) }
.portrait::before,.portrait::after { content:''; position:absolute; inset:-10px; border:1px solid color-mix(in srgb,var(--accent),transparent 38%); clip-path:polygon(0 0,18% 0,18% 1px,1px 1px,1px 18%,0 18%,0 0,100% 0,100% 18%,calc(100% - 1px) 18%,calc(100% - 1px) 1px,82% 1px,82% 0); opacity:.55; pointer-events:none }
.portrait::after { inset:-17px; opacity:.2; clip-path:none; border-color:var(--accent); animation:orbit 80s linear infinite }
i { position:absolute; left:var(--x); bottom:0; background:var(--accent); width:3px; height:6px; animation:drift 3s var(--delay) infinite linear }
.settings { display:grid; grid-template-columns:1fr 1fr; gap:12px 10px; max-width:400px; width:100%; margin:auto }
.settings small,label { display:block; text-align:left; font-size:13px; color:#e2f6ff }
.settings b,select { width:100%; height:38px; margin-top:6px; border-radius:6px; justify-content:center; font-size:14px }
select { background:#0b2139db; color:white; border:1px solid #84ccff69; padding:0 8px; cursor:pointer }
.intel { display:flex; flex-direction:column; min-height:0; background:linear-gradient(138deg,#122b43f2,#071b2df2 60%,#091b2df5); border:1px solid #6addff5c; border-radius:6px; overflow:hidden; transition:transform .4s }
.tabs { flex:none; overflow:auto; border-bottom:1px solid #77dcff38; gap:4px; padding:5px 8px; scrollbar-width:none; background:#091b2bd9 }
.tabs::-webkit-scrollbar { display:none }
.tabs button { flex:1 1 auto; min-width:max-content; white-space:nowrap; color:#abc7db; background:transparent; border:1px solid transparent; box-shadow:none; border-radius:6px; height:48px; padding:0 12px; font-size:14px }
.tabs button:hover,.tabs button[aria-pressed=true] { color:#fff; border-color:color-mix(in srgb,var(--accent),transparent 62%); box-shadow:inset 0 -2px var(--accent); background:color-mix(in srgb,var(--accent),transparent 90%) }
.tabs .fold { flex:0 }
.readout { flex:1; padding:clamp(18px,2.4vw,32px); overflow:auto; animation:reveal .35s ease-out; scrollbar-color:#52839f transparent }
h3 { font-size:24px; line-height:1.2; margin:4px 0 10px }
.summary { border-bottom:1px solid #7adfff35; padding:0 0 15px; color:#c1edff; font-size:14px; font-variant-numeric:tabular-nums }
.brief-enter-from .projection,.brief-leave-to .projection { transform:translateX(33cqw) scale(.75) }
.brief-enter-from .intel,.brief-leave-to .intel { transform:translateX(70cqw) }
.fragments { position:absolute; inset:0; pointer-events:none }
.fragments span { position:absolute; width:5px; height:10px; background:var(--accent); opacity:0; box-shadow:0 0 8px var(--accent) }
.brief-enter-active .fragments span { animation:scatter .45s reverse }
.brief-leave-active .fragments span { animation:scatter .45s }
@keyframes scatter { 0% { opacity:0 } 40% { opacity:1 } 100% { transform:var(--scatter); opacity:0 } }
@keyframes reveal { from { opacity:0; clip-path:inset(0 0 100%) } to { opacity:1; clip-path:inset(-20%) } }
@keyframes orbit { to { transform:rotate(360deg) } }
@keyframes drift { from { opacity:0 } 40% { opacity:.9 } to { opacity:0; transform:translate(12px,-30vh) } }
@container (min-width:801px) {
  .folded .body { grid-template-columns:0 minmax(0,1fr) }
  .folded .subject { visibility:hidden; overflow:hidden }
}
@container (max-width:800px) {
  .dossier { min-height:100dvh; padding:14px 12px 20px; gap:12px; overflow:auto; grid-template-rows:auto auto }
  .body { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(520px,62dvh) }
  .subject { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(105px,1fr) auto; gap:8px; padding:8px 2px 16px }
  .name { grid-column:1; grid-row:1 }
  h2 { font-size:24px }
  .name b { font-size:13px }
  .projection { grid-column:1; grid-row:2; min-height:105px }
  .settings { grid-column:1; grid-row:3; align-self:auto; gap:10px 8px; max-width:480px }
  .settings b,select { font-size:13px; padding:0 6px; gap:4px }
  .portrait { width:min(100%,520px); max-height:100% }
  .tabs .fold,.bar span { display:none }
  .tabs button { flex:0 0 auto; font-size:13px; height:42px; padding:0 11px; justify-content:center }
  .readout { padding:20px 16px 24px }
  .brief-enter-from .projection,.brief-leave-to .projection { transform:translateY(10px) scale(.94) }
}
@media (max-width:640px) { .bar { padding-left:58px } .switch { left:59% } .bar button { padding:8px } }
</style>
