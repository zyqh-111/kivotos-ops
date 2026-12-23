<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import { Matrix4 } from 'three'
import RaidDetail from './RaidDetail.vue'
import { ChevronLeft, ChevronRight, Search, Shield, Star, Swords, History, Sparkles } from 'lucide-vue-next'
import { armorIndex, armorName, raidCombat, type RaidBossData } from './raid-data'

const icons = import.meta.glob<string>('../images/raid/icon-hd/*.png', { eager: true, import: 'default' })
const portraits = import.meta.glob<string>('../images/raid/portrait/Boss_Portrait_*_Lobby.{png,webp}', { eager: true, import: 'default' })
const shields = import.meta.glob<string>('../筛选/符号/防御属性-*.svg', { eager: true, import: 'default' })
const armorPalette: Record<string, string> = {
  LightArmor: '#cf3450', HeavyArmor: '#ac7400', Unarmed: '#147fc5',
  ElasticArmor: '#904ac4', CompositeArmor: '#198b79',
}
const armorTypes = ['LightArmor', 'HeavyArmor', 'Unarmed', 'ElasticArmor', 'CompositeArmor']
const armors = armorTypes.map(armorName)
const colors = armorTypes.map(type => armorPalette[type] ?? '#506783')
const raidByName = new Map(raidCombat.bosses.map(raid => [raid.devName, raid]))
const roster = ([
  ['Binah','Binah','Boss_Portrait_Binah_Lobby.png','Binah'],
  ['Chesed','Chesed','Boss_Portrait_Chesed_Lobby.png','Chesed'],
  ['ShiroKuro','Shirokuro','Boss_Portrait_Shirokuro_Lobby.png','Shirokuro'],
  ['Hieronymus','Hieronymus','Boss_Portrait_Hieronymus_Lobby.png','Hieronymus'],
  ['Kaiten','KaitenFxMk0','Boss_Portrait_KaitenFxMk0_Lobby.png','KaitenFxMk0'],
  ['Perorodzilla','Perorozilla','Boss_Portrait_Perorozilla_Lobby.png','Perorozilla'],
  ['HOD','HOD','Boss_Portrait_HOD_Lobby.png','HOD'],
  ['Goz','Goz','Boss_Portrait_Goz_Lobby.png','Goz'],
  ['Gregorius','EN0005','Boss_Portrait_EN0005_Lobby.png','EN0005'],
  ['Hovercraft','RaidHoverCraft','Boss_Portrait_RaidHoverCraft_Lobby.png','RaidHoverCraft'],
  ['Kurokage','EN0006','Boss_Portrait_EN0006_Lobby.png','EN0006'],
  ['Geburah','EN0010','Boss_Portrait_EN0010_Lobby.webp','EN0010'],
  ['Yesod','EN0013','Boss_Portrait_EN0013_Lobby.webp','EN0013'],
  ['Drumbarka','EN0022','Boss_Portrait_EN0022_Lobby.webp','EN0022'],
  ['Nightmare','EN0023','Boss_Portrait_EN0023_Lobby.webp','EN0023'],
] as [string,string,string,string][]).map(([id,file,portraitFile,dataId], i) => {
  const data: RaidBossData | undefined = raidByName.get(dataId)
  if (!data) throw new Error(`Missing raid data for ${dataId}`)
  const armor = armorIndex(data.armorType)
  if (armor < 0) throw new Error(`Unsupported armor type ${data.armorType}`)
  return {
    id, dataId, data, name: data.name, armor, number: String(i+1).padStart(2,'0'),
    image: icons[`../images/raid/icon-hd/Icon_${file}.png`],
    portrait: portraits[`../images/raid/portrait/${portraitFile}`],
    portraitShape: portraitFile.endsWith('.webp') ? 'square' : 'wide',
  }
})
const shield = (i: number) => shields[`../筛选/符号/防御属性-${armors[i]}.svg`]
const query = ref(sessionStorage.getItem('raid-query') || '')
const open = ref(false)
const armor = ref(Number(sessionStorage.getItem('raid-armor') ?? -1))
const onlyStars = ref(sessionStorage.getItem('raid-only')==='true')
watch([query,armor,onlyStars],()=>{
  sessionStorage.setItem('raid-query',query.value)
  sessionStorage.setItem('raid-armor',String(armor.value))
  sessionStorage.setItem('raid-only',String(onlyStars.value))
})
const menu = ref('')
const effects = ref(localStorage.getItem('raid-effects') || (matchMedia('(prefers-reduced-motion: reduce)').matches?'关闭':'完整'))
watch(effects,value=>localStorage.setItem('raid-effects',value))
const recent = ref((localStorage.getItem('raid-recent') || '').split(',').filter(id=>roster.some(b=>b.id===id)))
function clearRecent() {
  recent.value = []
  localStorage.removeItem('raid-recent')
}
const stars = ref<string[]>(JSON.parse(localStorage.getItem('raid-stars') || '[]'))
function favorite(id: string) {
  stars.value = stars.value.includes(id) ? stars.value.filter(x => x !== id) : [...stars.value,id]
  localStorage.setItem('raid-stars', JSON.stringify(stars.value))
}
const results = computed(() => roster.filter(b =>
  (armor.value < 0 || b.armor === armor.value) && (!onlyStars.value || stars.value.includes(b.id)) &&
  `${b.name} ${b.id} ${b.number}`.toLowerCase().includes(query.value.trim().toLowerCase())))
const route = ref(location.hash)
const detail = computed(() => roster.find(b => route.value.split('?')[0] === `#/raid/${b.id}`))
watch(detail,b=>{
  if (!b) return
  recent.value=[b.id,...recent.value.filter(id=>id!==b.id)].slice(0,8)
  localStorage.setItem('raid-recent',recent.value.join(','))
},{immediate:true})
const sequence = computed(() => detail.value && results.value.includes(detail.value) ? results.value : roster)
function syncDetail() {
  route.value = location.hash
  menu.value = ''
  clear()
  open.value = false
  drag = undefined
}
function enter(e: MouseEvent,id: string) {
  if (suppressClick && e.detail > 0) {
    suppressClick = false
    clearTimeout(suppressClickTimer)
    return
  }
  if (selected.value !== id) {
    select(id)
    return
  }
  location.hash = `/raid/${id}`
}
window.addEventListener('hashchange', syncDetail)
const stage = ref<HTMLElement>()
const width = ref(0)
const observer = new ResizeObserver(([entry]) => width.value = entry.contentRect.width)
watch(stage, el => { if (el) observer.observe(el) })
const position = ref(Number(sessionStorage.getItem('raid-position') || 0))
const selected = ref('')
let target = position.value
watch(position,v=>{ if(Number.isInteger(v)) sessionStorage.setItem('raid-position',String(v)) })
let frame = 0
let suppressClick = false
let suppressClickTimer = 0
let drag: { x:number, time:number, start:number, speed:number, moved:boolean } | undefined
function clear() {
  selected.value = ''
}
function resetStage() {
  move(0)
}
function clickStage(e: MouseEvent) {
  if (suppressClick && e.detail > 0) {
    suppressClick = false
    clearTimeout(suppressClickTimer)
    return
  }
  resetStage()
}
watch(results, () => {
  clear()
  cancelAnimationFrame(frame)
  drag = undefined
  position.value = target = 0
})
const step = computed(() => Math.min(310,width.value * (width.value < 710 ? .55 : .178)))
function distance(index: number) {
  const n = results.value.length
  if (n <= 5 && width.value >= 710) return index - (n-1)/2
  const diff = index - position.value
  return diff - n * Math.round(diff/n)
}
const panels = computed(() => results.value.map((boss, i) => {
  const d = distance(i)
  const active = boss.id === selected.value
  const back = !!selected.value && !active
  const compact = width.value < 710
  const offset = selected.value && !compact && results.value.length <= 5
    ? i - results.value.findIndex(b => b.id === selected.value) : d
  const slot = selected.value && !compact && results.value.length <= 5
    ? offset - results.value.length * Math.round(offset/results.value.length) : d
  const x = slot * step.value
  const depth = Math.min(2,Math.abs(slot))
  const scale = active ? 1.49 : back ? 1 - depth*.09 : compact ? 1.28-depth*.24 : 1+.1*depth+.05*depth**2
  const matrix = new Matrix4().makeRotationY(slot * (back ? .12 : -.135))
  matrix.setPosition(x,0,active ? 80 : back ? -80 : 0)
  return { boss, active, back, slot, style: {
    transform:`translate(-50%,-50%) matrix3d(${matrix.elements.join(',')})`,
    height:`${scale*59}%`, width:`${step.value*(active ? 1.26 : back ? .76 : .9)}px`,
    opacity: Math.min(1, (compact ? 1.5 : 3)-Math.abs(slot))* (back ? .57 : 1),
    '--armor':colors[boss.armor], '--art':`url("${boss.image}")`,
  }}
}).filter(p => p.style.opacity > 0))
function move(to: number) {
  clear()
  cancelAnimationFrame(frame)
  target = to
  if (effects.value==='关闭') { position.value=to; return }
  const start = position.value
  const time = performance.now()
  function tick(now: number) {
    const t = Math.min(1,Math.max(0,(now-time)/700))
    position.value = start+(target-start)*(1-(1-t)**3)
    if (t < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
function select(id: string) {
  const index = results.value.findIndex(b => b.id === id)
  if (index < 0) return
  move(Math.round(position.value + distance(index)))
  selected.value = id
}
const rotating = computed(() => results.value.length > (width.value < 710 ? 1 : 5))
function advance(delta: number) {
  if (rotating.value) move(Math.round(target) + delta)
  else if (results.value.length) {
    const n = results.value.length
    const i = results.value.findIndex(b => b.id === selected.value)
    select(results.value[(n+(i < 0 ? Math.floor(n/2) : i)+delta)%n].id)
  }
}
let lastWheel = -Infinity
function wheel(e: WheelEvent) {
  if (e.timeStamp-lastWheel < 240 || drag) return
  lastWheel = e.timeStamp
  advance(Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY) ? e.deltaX : e.deltaY))
}
function down(e: PointerEvent) {
  if (e.button || !e.isPrimary || !rotating.value) return
  drag = {x:e.clientX, start:position.value, speed:0, time:e.timeStamp, moved:false}
}
function slide(e: PointerEvent) {
  if (!drag || !e.isPrimary) return
  const dx = drag.x-e.clientX
  if (!drag.moved && Math.abs(dx)<6) return
  stage.value?.setPointerCapture(e.pointerId)
  drag.moved = true
  clear()
  cancelAnimationFrame(frame)
  const next = drag.start+dx/step.value
  drag.speed = (next-position.value)/Math.max(8,e.timeStamp-drag.time)
  drag.time = e.timeStamp
  position.value = next
}
function up(e: PointerEvent) {
  if (drag?.moved) {
    move(Math.round(position.value+(e.timeStamp-drag.time<90 ? Math.max(-3,Math.min(3,drag.speed*130)) : 0)))
    suppressClick = true
    clearTimeout(suppressClickTimer)
    suppressClickTimer = window.setTimeout(() => { suppressClick = false },250)
  }
  drag = undefined
}
function key(e: KeyboardEvent) {
  if (detail.value) return
  if (e.key === 'Escape') { resetStage(); open.value = false; menu.value='' }
  if (e.target instanceof HTMLInputElement || document.querySelector('.drawer')) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') advance(e.key === 'ArrowRight' ? 1 : -1)
}
window.addEventListener('keydown',key)
onUnmounted(() => {
  window.removeEventListener('hashchange', syncDetail)
  observer.disconnect()
  clearTimeout(suppressClickTimer)
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown',key)
})
</script>

<template>
  <section class="raid" :data-effects="effects" @click="open=false; menu=''">
    <div class="tools" :inert="!!detail">
      <h1><Swords />总力战 <small>TOTAL ASSAULT</small></h1>
      <div class="filters" @click.stop>
        <button :aria-expanded="open" @click="open=!open; menu=''"><Shield />{{ armors[armor] || '防御属性' }}</button>
        <div v-if="open" class="options">
          <button :aria-pressed="armor===-1" @click="armor=-1">全部</button>
          <button v-for="(name,i) in armors" :key="name" :title="name" :aria-pressed="armor===i"
            :style="{background:colors[i]}" @click="armor=armor===i ? -1 : i"><img :src="shield(i)" :alt="name"></button>
        </div>
      </div>
      <button title="只看收藏" :aria-pressed="onlyStars" @click="onlyStars=!onlyStars"><Star /></button>
      <label><Search /><input v-model="query" type="search" placeholder="搜索 Boss" aria-label="搜索 Boss"></label>
      <div class="utilities" @click.stop="open=false">
        <button title="最近浏览" :aria-expanded="menu==='history'" @click="menu=menu==='history'?'':'history'"><History/></button>
        <button title="特效等级" :aria-expanded="menu==='effects'" @click="menu=menu==='effects'?'':'effects'"><Sparkles/></button>
        <div v-if="menu" class="popup">
          <template v-if="menu==='history'">
            <b>{{recent.length?'最近浏览':'暂无浏览记录'}}</b>
            <a v-for="id in recent" :key="id" :href="`#/raid/${id}`">{{roster.find(b=>b.id===id)?.name}}</a>
            <button v-if="recent.length" @click="clearRecent">清空记录</button>
          </template>
          <template v-else>
            <b>特效等级</b>
            <button v-for="mode in ['完整','精简','关闭']" :key="mode" :aria-pressed="effects===mode" @click="effects=mode;menu=''">{{mode}}</button>
          </template>
        </div>
      </div>
    </div>
    <div ref="stage" class="stage" :inert="!!detail" :class="{ rotating }" @wheel.prevent="wheel" @pointerdown="down"
      @pointermove="slide" @pointerup="up" @pointercancel="up" @pointerleave="drag=undefined" @click.self="clickStage">
      <div v-for="{boss,style,active,back} in panels" :key="boss.id" class="panel" :class="{active,back}" :style="style">
        <button class="face" :aria-label="boss.name" :aria-pressed="active" @click="enter($event,boss.id)">
          <span class="badge"><img :src="shield(boss.armor)" alt="">{{armors[boss.armor]}}</span>
          <img class="art" :src="boss.image" alt="" draggable="false">
          <span class="caption"><small>RAID / {{boss.number}}</small><strong>{{boss.name}}</strong>{{boss.id.toUpperCase()}}</span>
          <i v-for="k in (effects==='完整' && !detail ? 9 : 0)" :key="k" :style="{left:`${k*11-5}%`,animationDelay:`-${k*1.43}s`}"></i>
        </button>
        <button class="star" :aria-pressed="stars.includes(boss.id)" :title="(stars.includes(boss.id)?'取消收藏':'收藏')+boss.name"
          @pointerdown.stop @click="favorite(boss.id)"><Star /></button>
      </div>
      <div v-if="!results.length" class="empty">没有符合条件的 Boss
        <button @click="query=''; armor=-1; onlyStars=false">重置筛选</button>
      </div>
      <template v-if="rotating">
        <button class="prev" title="上一个 Boss" @pointerdown.stop @click="advance(-1)"><ChevronLeft /></button>
        <button class="next" title="下一个 Boss" @pointerdown.stop @click="advance(1)"><ChevronRight /></button>
      </template>
    </div>
    <Transition name="brief">
      <RaidDetail v-if="detail" :route="route" :effects="effects" :boss="detail" :sequence="sequence" :armor="armors[detail.armor]"
        :shield="shield(detail.armor)" :color="colors[detail.armor]" :starred="stars.includes(detail.id)"
        @favorite="favorite(detail.id)" />
    </Transition>
  </section>
</template>

<style scoped>
.raid { position:relative; height:100dvh; isolation:isolate; overflow:clip; container-type:inline-size }
.utilities { display:flex; gap:6px; position:relative }
.popup { position:absolute; right:0; top:48px; background:white; display:grid; gap:6px; width:150px; max-height:60dvh; overflow:auto; padding:12px; border-radius:6px; box-shadow:0 6px 22px #102c4855 }
.popup a { padding:6px; color:#17577b; text-decoration:none }
.popup a:hover,.popup button[aria-pressed=true] { background:#d5f5ff }
.raid[data-effects="关闭"] :deep(*) { animation:none!important; transition:none!important }
.raid:not([data-effects="完整"]) .back { filter:brightness(.7) }
.brief-enter-active,.brief-leave-active { transition:opacity .45s }
.brief-enter-from,.brief-leave-to { opacity:0 }
.stage,.tools { transition:opacity .35s }
.stage[inert],.tools[inert] { opacity:0 }
.stage[inert] i { animation-play-state:paused }
.tools,.tools label,button,h1,.options,.badge { display:flex; align-items:center; justify-content:center; gap:8px }
.tools { position:absolute; inset:24px 4% auto; z-index:4; gap:12px }
h1 { margin:0 12px 0 0; font-size:24px; font-style:italic }
h1 small { font: bold italic 12px Arial; color:#1674a1 }
button,label,.options { border-radius:8px; background:#fffffff2; color:#17577b; height:42px; padding:0 12px; font: bold 14px "Microsoft YaHei",sans-serif }
button { font-weight:bold; white-space:nowrap }
button:hover,button[aria-expanded=true] { background:#d5f5ff }
button[aria-pressed=true]:not(.face) { outline:2px solid #28b8ff }
button[aria-pressed=true] svg { fill:#ffcf45; color:#ffb31d }
button:focus-visible { outline:2px solid #48d9ff; outline-offset:2px }
svg,img { width:20px; height:20px; flex:none }
.filters { all:unset; position:relative; margin-right:auto }
.options { position:absolute; top:50px; left:0; padding:6px; box-shadow:0 8px 25px #1235 }
.options button { height:36px; padding:0 9px }
.options button[aria-pressed=true],.popup button[aria-pressed=true] { border-radius:6px }
label { box-shadow:0 3px 10px #1e629326; min-width:0 }
input { background:none; border:0; width:165px; min-width:0; font-size:15px; color:inherit }
.stage { position:absolute; inset:80px 0 10px; perspective:1800px; touch-action:pan-y; user-select:none; display:grid; place-content:center }
.panel { position:absolute; top:50%; left:50%; transition:width .45s,height .45s,filter .7s; filter:drop-shadow(0 13px 10px #0a355940) }
.stage:not(.rotating) .panel { transition:all .7s }
.back { filter:brightness(.65) blur(1.6px) }
.active { z-index:2; filter:drop-shadow(0 0 14px #24cafb99) }
.face { position:absolute; inset:0; width:100%; height:100%; padding:0; overflow:hidden; color:white;
  border:2px solid #8bd9ee; border-radius:50% / 3%; background:#102a44; box-shadow:inset 0 0 22px #00aaff55;
  transition:border-color .25s,box-shadow .25s }
.face:hover { background:#102a44 }
.face:focus-visible { outline:3px solid #b7f5ff; outline-offset:4px }
.face::before,.face::after { content:''; position:absolute; inset:0 }
.face::before { background:var(--art) center/cover; filter:blur(12px); opacity:.55 }
.face::after { background:repeating-linear-gradient(transparent 0 4px,#1427360b 4px 5px),
  linear-gradient(#04182b9c 0,#04182b40 14%,transparent 28% 66%,#04182b9c 100%);
  box-shadow:inset 0 0 16px #37ccff55; pointer-events:none }
.art { position:absolute; inset:0; width:100%; height:100%; object-fit:cover }
.active .face { border-color:#c7f7ff; box-shadow:inset 0 0 24px #00aaff68,0 0 0 1px #6ce8ff66 }
.badge,.caption,.star { position:absolute; z-index:1 }
.badge { top:6%; left:5%; font-size:12px; gap:4px; padding:4px 6px; border-radius:4px; background:var(--armor) }
.badge img { width:16px; height:16px }
.star { top:5%; right:4%; width:32px; height:32px; padding:0; background:#07203999; color:white; border:0 }
.star:hover { background:#17699e }
.caption { bottom:7%; inset-inline:3%; font: bold 11px Arial; color:#bdeeff; overflow-wrap:anywhere }
.caption small { color:#70f5ff; font:bold italic 12px monospace }
strong { display:block; color:white; margin:5px 0; font-size:20px }
i { position:absolute; bottom:0; width:3px; height:6px; background:#afffff; box-shadow:0 0 7px cyan; animation:spark 5s infinite linear; z-index:1 }
@keyframes spark { from { transform:translateY(0) rotate(35deg) } to { transform:translateY(-63vh) rotate(180deg); opacity:0 } }
.prev,.next { position:absolute; top:calc(50% - 21px); z-index:3; width:36px; padding:0 }
.prev { left:1% } .next { right:1% }
.empty { display:grid; gap:18px; font-weight:bold }
@container (max-width:950px) {
  h1 small { display:none }
  strong { font-size:16px }
  .badge { font-size:11px; padding:3px; gap:2px }
  .star { right:2%; width:26px; height:26px }
}
@container (max-width:710px) {
  .utilities { position:absolute; top:2px; right:0 }
  .utilities button { padding:0 7px }
  h1 small { display:none!important }
  .tools { top:14px; flex-wrap:wrap; gap:6px }
  h1 { flex-basis:100%; margin:0; font-size:21px; height:46px }
  h1 small { display:inline }
  label { flex:1 }
  input { width:100% }
  .stage { top:116px }
  .panel { max-height:560px }
}
</style>
