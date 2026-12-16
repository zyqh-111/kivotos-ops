<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onUnmounted, ref, watch } from 'vue'
import { Check, Undo2 } from 'lucide-vue-next'
import { buildKey, modesOf, studentKey, readTraining, shareSlots } from './student-modes'
import { ArrowLeft, Pin, Expand, X, ChevronDown, ChevronUp, Timer, Plus, Minus, Crosshair, GitBranch, Heart, TrendingUp, Package, Star, GraduationCap, Sparkles, ArrowUpRight, MoveRight } from 'lucide-vue-next'
import { relatedSkills } from './student-skills'
import SkillIcon from './SkillIcon.vue'
import RememberedDetails from './RememberedDetails.vue'
import { image, positions, equipmentNames, terrainGrades, skillText, type Student, type Equipment } from './student-data'
import { bonusText, calculateStats, caps, preset, selectStars } from './student-stats'
import LevelControl from './LevelControl.vue'
import StatSummary from './StatSummary.vue'
import BattleEffects from './BattleEffects.vue'
import { resolveEffects,type EffectChoice } from './battle'
const StudentStories = defineAsyncComponent(() => import('./StudentStories.vue'))
const StudentVoices = defineAsyncComponent(() => import('./StudentVoices.vue'))
const MaterialRow = defineAsyncComponent(() => import('./MaterialRow.vue'))
const TrainingTools = defineAsyncComponent(() => import('./TrainingTools.vue'))
const props = defineProps<{
  student: Student; students: Student[]; localization: Record<string, Record<string, string>>
  equipment: Equipment[]; pinned: boolean; detailList: Student[]
  filterImage: (key: string, option: string) => string | undefined
}>()
const emit = defineEmits<{ back: []; pin: []; navigate: [id:number] }>()
const morphIds = computed(()=>modesOf(props.student.Id)??[])
const morphs = computed(()=>props.students.filter(s=>morphIds.value.includes(s.Id)))
const detailIndex = computed(()=>props.detailList.findIndex(s=>studentKey(s.Id)===studentKey(props.student.Id)))
function navigateDetail(delta:number){const next=props.detailList[detailIndex.value+delta];if(next)emit('navigate',next.Id)}
const tab = ref('档案')
const art = ref('portrait')
const dialog = ref<HTMLDialogElement>()
const expandButton = ref<HTMLButtonElement>()
const profileKey = computed(() => buildKey(props.student.Id))
function readBuild() {
  try { return readTraining(props.student,props.students)??{} }
  catch { return {} }
}
const build = ref<Record<string, number>>(readBuild())
let committed={...build.value}
const previous=ref<Record<string,number>>()
const hoverRank=ref(0)
const hoverStar=ref(0)
function undo() {
  if(!previous.value) return
  build.value={...previous.value}
  saveBuild(true)
}
function setBuild(key:string, value:number, min:number, max:number) {
  build.value[key] = Math.max(min, Math.min(max, value))
  saveBuild()
}
function saveBuild(undoing=false) {
  shareSlots(build.value,props.student,props.students)
  previous.value=undoing?undefined:committed
  committed={...build.value}
  try { localStorage.setItem(profileKey.value, JSON.stringify(build.value)) } catch {}
}
function setPotential(value:number) {
  for(let n=0;n<3;n++) build.value[`potential:${n}`]=value
  saveBuild()
}
function applyPreset(max:boolean) {
  for(let i=0;i<3;i++) delete build.value[`gearLv:${i}`]
  Object.assign(build.value,preset(props.student,max))
  saveBuild()
}
function level(key:string, initial:number, min:number, max:number) {
  return Math.max(min,Math.min(max,build.value[key] ?? initial))
}
const attributesOpen = ref(true)
try { attributesOpen.value=localStorage.getItem('atlas-section:overview')!=='false' } catch {}
watch(attributesOpen,value=>{try {localStorage.setItem('atlas-section:overview',String(value))} catch {}})
const preview = ref(false)
const enhanced = computed(()=>preview.value !== (panel.value.rank>=2))
watch(tab,()=>preview.value=false)
const content = ref<HTMLElement>()
function scrollContent(event:WheelEvent) {
  const panel = content.value
  if (!panel || event.ctrlKey || getComputedStyle(panel).overflowY !== 'auto') return
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? panel.clientHeight : 1
  panel.scrollTop += event.deltaY * unit
}
const skillKey = (key:string) => `skill:${key}`
const rarityMin = computed(() => props.student.StarGrade)
const alts = computed(() => props.students.filter(s => s.Id === props.student.Id || props.student.FavorAlts?.includes(s.Id)))
const skillList = computed(() => Object.entries(props.student.Skills)
  .filter(([key,s]) => s.Name && key !== 'WeaponPassive' && key !== 'Normal')
  .map(([key,base]) => {
    const type = key === 'Passive' && enhanced.value ? 'WeaponPassive' : key
    const skill = key==='Public'&&preview.value&&props.student.Skills.GearPublic?.Name?props.student.Skills.GearPublic:props.student.Skills[type]
    const max = Math.max(1, ...(skill.Parameters ?? []).map(p => p.length), skill.Cost?.length ?? 1)
    const storageKey = skillKey(base.Name ?? key)
    const lv=level(storageKey,max,1,max)
    const related=relatedSkills(props.student,key,skill).filter(entry=>entry.type!=='Normal').map(entry=>{
      const parent=entry.skill.Parameters?.[0]?.length===10
        ? props.student.Skills[entry.type??''] : undefined
      return {...entry,lv:parent?.Name ? level(skillKey(parent.Name),10,1,10) : lv}
    })
    return { key, type, skill, max, storageKey, lv, related }
  }))
function text(group: string, key: unknown) { return props.localization[group]?.[String(key)] ?? String(key ?? '') }
function contributions(source:string) {
  return panel.value.bonuses.filter(b=>source.startsWith('好感 · ')?b.source===source:b.source.startsWith(source)).map(b=>{
    return `${text('Stat',b.stat.split('_')[0])} ${bonusText(b.stat,b.amount)}`
  })
}
async function jumpTo(id:string) {
  tab.value='属性'
  await nextTick()
  content.value?.querySelector<HTMLElement>('#'+id)?.focus()
}
const info = computed(() => [
  ['学园', text('School', props.student.School), 'School'], ['社团', text('Club', props.student.Club)],
  ['战略定位', text('SquadType', props.student.SquadType)], ['战术类别', text('TacticRole', props.student.TacticRole), 'TacticRole'],
  ['攻击属性', text('BulletType', props.student.BulletType), 'BulletType'], ['防御属性', text('ArmorType', props.student.ArmorType), 'ArmorType'],
  ['站位', positions[props.student.Position]], ['武器种类', props.student.WeaponType],
].map(([name, value, key]) => ({ name, value, icon: key && props.filterImage(key, String(props.student[key])) })))
const profile = computed(() => [
  ['姓名', `${props.student.FamilyName ?? ''} ${props.student.PersonalName ?? ''}`],
  ['年龄', props.student.CharacterAge], ['生日', props.student.Birthday], ['身高', props.student.CharHeightMetric],
  ['学年', props.student.SchoolYear], ['声优', props.student.CharacterVoice],
  ['画师', props.student.Illustrator], ['设计师', props.student.Designer],
  ['兴趣', props.student.Hobby],
].filter(([, value]) => value))
const battle=ref<EffectChoice[]>([])
const clock=ref(0)
watch(()=>props.student.Id,()=>{
  battle.value=[]
  clock.value=0
  preview.value=false
  if(!props.student.MemoryLobby?.some(Boolean)) art.value='portrait'
})
function shortcut(event:KeyboardEvent) {
  if(!content.value?.getClientRects().length || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
    document.querySelector('dialog[open]') || (event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return
  if(event.key==='ArrowLeft'||event.key==='ArrowRight') {
    event.preventDefault()
    if(!event.repeat && detailIndex.value>=0) navigateDetail(event.key==='ArrowLeft'?-1:1)
  } else if(/^[1-4]$/.test(event.key)) tab.value=['档案','资料','技能','属性'][Number(event.key)-1]
}
window.addEventListener('keydown',shortcut)
onUnmounted(()=>window.removeEventListener('keydown',shortcut))
const panel = computed(()=>calculateStats(props.student,alts.value,props.equipment,build.value,resolveEffects(battle.value,clock.value).bonuses))
const upgrades=computed(()=>{
  const current=panel.value
  const options:{name:string; icon?:string; patch:Record<string,number>}[]=[]
  for(const slot of current.slots) {
    if(slot.tier===slot.maxTier) continue
    const item=props.equipment.find(e=>e.Category===slot.category && e.Tier===slot.tier+1)
    options.push({name:`${equipmentNames[slot.category]??slot.category} T${slot.tier+1} 满级`,icon:item && image(`equipment/icon/${item.Icon}.webp`),patch:{[`gear:${slot.index}`]:slot.tier+1}})
  }
  if(current.rank<4) options.push({name:`专武 ${current.rank+1} 星满级`,icon:image(`weapon/${props.student.WeaponImg}.webp`),patch:selectStars(5,current.rank+1)})
  if(props.student.Gear?.Name && current.gear<2) options.push({name:`爱用品 T${current.gear+1}`,icon:image(`gear/full/${props.student.Id}.webp`),patch:{favorite:current.gear+1}})
  return options.map(({name,icon,patch})=>{
    const nextBuild:Record<string,number>={...build.value,...patch}
    for(const slot of current.slots) if(`gear:${slot.index}` in patch) delete nextBuild[`gearLv:${slot.index}`]
    const next=calculateStats(props.student,alts.value,props.equipment,nextBuild,resolveEffects(battle.value,clock.value).bonuses)
    const changes=next.stats.flatMap(row=>{
      const old=current.stats.find(r=>r.key===row.key)
      if(!old || !Number.isFinite(row.total-old.total) || row.total===old.total) return []
      return [`${text('Stat',row.key)} ${bonusText(row.key,row.total-old.total)}`]
    })
    const conditions:string[]=[]
    if(patch.star && current.star<5) conditions.push('含学生升至五星')
    if(patch.weaponRank===3) for(const terrain in next.terrain) {
      if(next.terrain[terrain]!==current.terrain[terrain]) changes.push(`地形 ${terrainGrades[current.terrain[terrain]]} → ${terrainGrades[next.terrain[terrain]]}`)
    }
    if(patch.favorite===2 && props.student.Skills.GearPublic) changes.push('普通技能＋')
    if(patch.favorite && next.requirement) conditions.push(`需要好感 ${next.requirement}`)
    return {name,icon,changes,conditions}
  })
})
const snapshotKey=`${profileKey.value}:snapshot`
const snapshot=ref<Record<string,number>>()
try { snapshot.value=JSON.parse(localStorage.getItem(snapshotKey)??'null') } catch {}
const before=computed(()=>snapshot.value ? calculateStats(props.student,alts.value,props.equipment,snapshot.value) : undefined)
function capture() {
  snapshot.value={...build.value}
  try { localStorage.setItem(snapshotKey,JSON.stringify(snapshot.value)) } catch {}
}
function restore(saved:Record<string,number>) {
  build.value={...saved}
  saveBuild()
}
function changeTier(index:number,tier:number) {
  delete build.value[`gearLv:${index}`]
  setBuild(`gear:${index}`,tier,0,panel.value.slots[index].maxTier)
}
function setStars(star:number,rank=0) {
  Object.assign(build.value,selectStars(star,rank))
  saveBuild()
}
function setRank(n:number) {
  setStars(5,panel.value.rank===n?0:n)
}
const weaponIcon = computed(() => props.student.WeaponImg ? image(`weapon/${props.student.WeaponImg}.webp`) : '')
function trimWeapon(event:Event) {
  const img = event.target as HTMLImageElement
  const canvas = document.createElement('canvas')
  const w = canvas.width = img.naturalWidth
  const h = canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(img,0,0)
  const pixels = ctx.getImageData(0,0,w,h).data
  let left=w, top=h, right=-1, bottom=-1
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    if(pixels[(y*w+x)*4+3]<12) continue
    left=Math.min(left,x); right=Math.max(right,x)
    top=Math.min(top,y); bottom=Math.max(bottom,y)
  }
  if(right<left) return
  canvas.width=right-left+1
  canvas.height=bottom-top+1
  ctx.drawImage(img,-left,-top)
  img.onload=null
  img.src=canvas.toDataURL()
}
const skillAssets = import.meta.glob<string>('../images/buff/*.webp', {eager:true,import:'default'})
function htmlDescription(skill:import('./student-data').Skill, lv:number) {
  const color=({Explosion:'#d53545',Pierce:'#a87b00',Mystic:'#1479b8',Sonic:'#9253b7',Chemical:'#27804b'} as Record<string,string>)[props.student.BulletType] ?? '#1479b8'
  let html=(skill.Desc ?? '').replace(/<\?(\d+)>/g,(_m,n)=>`<em style="color:${color}">${skill.Parameters?.[Number(n)-1]?.[lv-1] ?? '—'}</em>`)
  html=html.replace(/<b>(.*?)<\/b>/g,'<strong>$1</strong>')
  html=html.replace(/<([bdcs]):([^>]+)>/g,(_m,kind,rawKey)=>{
    const [key,custom]=rawKey.split('=')
    const buffType=({b:'Buff',d:'Debuff',c:'CC',s:'Special'} as Record<string,string>)[kind]
    const id=`${buffType}_${key}`
    const src=skillAssets[`../images/buff/${id}.webp`]
    const label=custom?.replace(/^['"]|['"]$/g,'') ?? props.localization.BuffName?.[`${buffType}_${key}`] ?? props.localization.Stat?.[key] ?? key
    const tint=kind==='d'?'#0c274c':kind==='c'?'#2f0c4c':kind==='s'?'#4c260c':'#4b100d'
    const tip=(props.localization.BuffTooltip?.[id] || props.localization.BuffNameLong?.[id] || label)
      .replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/"/g,'&quot;').replace(/\r?\n/g,'&#10;')
    return `<button type="button" class="effect" style="color:${tint}" data-tip="${tip}">${src?`<img src="${src}" alt="">`:'◆'}${label}</button>`
  }).replace(/<(?!\/?(?:strong|em|button|br|img)\b)[^>]*>/g,'')
  html=html.replace(/\n/g,'<br>')
  return html
}
const skillDuration = (skill:import('./student-data').Skill) => skill.Duration
const materials = (key:string):number[][] => (key==='Ex' ? props.student.SkillExMaterial : props.student.SkillMaterial) ?? []
const quantities = (key:string) => key==='Ex' ? props.student.SkillExMaterialAmount : props.student.SkillMaterialAmount
const artSrc = computed(() => image(`student/${art.value}/${props.student.Id}.webp`))
async function showArt() { dialog.value?.showModal(); await nextTick(); dialog.value?.querySelector('button')?.focus() }
function closeArt() { dialog.value?.close() }
function restoreFocus() { expandButton.value?.focus() }
onUnmounted(closeArt)
</script>

<template>
  <div class="detail-toolbar">
    <button class="action" @click="$emit('back')"><ArrowLeft />学生图鉴</button>
    <div class="detail-navigation"><button class="action" aria-label="上一名学生" :disabled="detailIndex<=0" @click="navigateDetail(-1)"><ChevronUp /></button><button class="action" aria-label="下一名学生" :disabled="detailIndex<0||detailIndex>=detailList.length-1" @click="navigateDetail(1)"><ChevronDown /></button></div>
    <button class="action" :class="{ pinned }" :aria-pressed="pinned" @click="$emit('pin')"><Pin :fill="pinned ? 'currentColor' : 'none'" />{{ pinned ? '已收藏' : '收藏' }}</button>
  </div>
  <div class="student-detail" @wheel.self.passive="scrollContent">
    <div class="art-column" @wheel.passive="scrollContent">
      <div v-if="alts.length > 1" class="alt-list" aria-label="服装版本">
        <a v-for="s in alts" :key="s.Id" :href="`#/students/${s.Id}`" :aria-current="s.Id === student.Id ? 'page' : undefined" :title="s.Name"><img :src="image(`student/icon/${s.Id}.webp`)" :alt="s.Name"></a>
      </div>
      <div class="art-stage">
        <Transition name="portrait"><img :key="artSrc" :src="artSrc" :alt="`${student.Name}${art === 'portrait' ? '立绘' : '回忆大厅'}`" :class="{ lobby: art === 'lobby' }"></Transition>
        <button ref="expandButton" class="action art-expand" title="查看大图" @click="showArt"><Expand /></button>
      </div>
      <div class="art-modes" role="group" aria-label="图片类型">
        <button :aria-pressed="art === 'portrait'" @click="art = 'portrait'">立绘</button>
        <button v-if="Array.isArray(student.MemoryLobby) && student.MemoryLobby.some(Boolean)" :aria-pressed="art === 'lobby'" @click="art = 'lobby'">回忆大厅</button>
      </div>
    </div>
    <div ref="content" class="detail-content">
      <div class="student-heading">
        <div v-if="morphs.length>1" class="style-switch" role="group" aria-label="学生模式">
          <a v-for="s in morphs" :key="s.Id" :href="`#/students/${s.Id}`" :aria-current="s.Id===student.Id?'page':undefined">
            <img :src="image(`student/portrait/${s.Id}.webp`)" alt="" :class="'crop-'+s.Id">
            <Check v-if="s.Id===student.Id" :size="18" :stroke-width="4"/>
            {{ s.Id===10098?'1号·坦克':s.Id===10099?'2号·输出':s.Id===10143?'瞬':'雪玲' }}
          </a>
        </div>
        <h1>{{ student.Name }} <span class="detail-stars" :aria-label="`初始${student.StarGrade}星`"><img v-for="n in student.StarGrade" :key="n" src="/rank-gold.png" alt=""></span></h1>
        <div class="identity">{{ info[0]?.value }} / {{ info[1]?.value }}
          <span v-for="fact in info.slice(3,6)" :key="fact.name" :title="fact.name" :class="{ 'monochrome-icon': ['战术类别'].includes(fact.name) }"><img v-if="fact.icon" :src="fact.icon" alt="">{{ fact.value }}</span>
        </div>
      </div>
      <div class="detail-tabs" role="tablist" aria-label="学生资料分类">
        <button v-for="t in ['档案','资料','技能','属性']" :id="`tab-${t}`" :key="t" role="tab" :aria-selected="tab === t" aria-controls="detail-panel" @click="tab = t">{{ t }}</button>
      </div>
      <div :key="tab" id="detail-panel" role="tabpanel" :aria-labelledby="`tab-${tab}`">
        <template v-if="tab === '档案'">
          <h2>个人档案</h2>
          <dl class="profile-facts"><div v-for="[name, value] in profile" :key="String(name)" :class="{wide:name==='兴趣'}"><dt>{{ name }}</dt><dd>{{ value }}</dd></div></dl>
          <h2>战斗信息</h2>
          <dl class="battle-facts"><div v-for="fact in info" :key="fact.name"><dt>{{ fact.name }}</dt><dd><img v-if="fact.icon" :class="{ 'monochrome-icon': ['学园','战术类别'].includes(fact.name) }" :src="fact.icon" alt="">{{ fact.value }}</dd></div></dl>
          <div class="terrains"><span v-for="(name,key) in {Street:'市街',Outdoor:'室外',Indoor:'室内'}" :key="key">{{ name }}
            <img :src="filterImage(key+'BattleAdaptation', String(panel.terrain[key]))" alt="">{{ terrainGrades[panel.terrain[key]] }}
          </span></div>
        </template>
        <template v-else-if="tab === '资料'">
          <StudentStories :key="student.Id" :student="student" :bgm="localization.BGM" />
          <StudentVoices :key="`voice-${student.Id}`" :id="student.Id" :labels="localization.VoiceClip" :groups="localization.VoiceClipGroup" />
          <h2>养成加成</h2>
          <button class="bonus-link" @click="jumpTo('student-bonds')"><Heart :size="18"/>好感等级
            <span>{{ contributions('好感 · ').join(' · ') || '暂无加成' }}</span><ChevronDown :size="16"/></button>
          <button class="bonus-link" @click="jumpTo('student-potential')"><TrendingUp :size="18"/>能力解放
            <span>{{ panel.potentialUnlocked ? contributions('能力解放').join(' · ') || '暂无加成' : '五星且 Lv.90 解锁' }}</span><ChevronDown :size="16"/></button>
        </template>
        <template v-else-if="tab === '技能'">
          <section v-for="{ key, type, skill, max, storageKey, lv, related } in skillList" :key="key" class="skill-row">
            <div class="skill-heading">
              <SkillIcon :icon="skill.Icon" :bullet="student.BulletType"/>
              <div><small class="skill-type"><span>{{ text('SkillType', key==='Public'&&preview?'GearPublic':type) }}</span>
                <button v-if="key==='Passive' && student.Skills.WeaponPassive?.Name" class="passive-toggle"
                  :aria-pressed="enhanced" :title="enhanced?'查看普通被动':'查看强化被动'" @click="preview=!preview">
                  <component :is="enhanced?Minus:Plus" :size="16" :stroke-width="3" />
                </button>
                <button v-if="key==='Public'&&student.Skills.GearPublic?.Name" class="passive-toggle" :aria-pressed="preview" :title="preview?'查看普通技能':'查看爱用品强化技能'" @click="preview=!preview"><component :is="preview?Minus:Plus" :size="16" :stroke-width="3"/></button>
                <template v-if="key==='Passive'">{{ preview?'预览':'' }}{{ panel.passive?'':' · 未启用' }}</template>
              </small><h2>{{ skill.Name }}</h2></div>
              <LevelControl class="skill-stepper" :label="`${skill.Name}等级`" :value="lv" :max="max" @change="setBuild(storageKey,$event,1,max)"/>
            </div>
            <p v-if="skill.Cost?.length" class="cost">COST {{ skill.Cost[lv-1] }}</p>
            <p class="multiline skill-description" v-html="htmlDescription(skill,lv)"></p>
            <div class="skill-meta">
              <span v-if="skill.Range" :title="`射程 ${skill.Range}`"><img src="../images/staticon/svg/Range.svg" alt=""> {{ skill.Range.toLocaleString() }}</span>
              <template v-for="(area,i) in skill.Radius" :key="i"><span v-if="area.Type==='Obb' && area.Height" :title="`直线范围长度 ${area.Height}`"><MoveRight :size="16"/>{{ area.Height.toLocaleString() }}</span></template>
              <span v-if="skillDuration(skill)" :title="`动画时间 ${(skillDuration(skill)!/30).toFixed(2)} 秒`"><Timer :size="16" /> {{ (skillDuration(skill)!/30).toFixed(2) }}秒</span>
            </div>
            <details v-if="related.length" class="related material-details">
              <summary><GitBranch :size="16"/>关联技能 <small>{{ related.length }}</small></summary>
              <article v-for="({skill:child,unit,lv:childLv,type:childType},index) in related" :key="index">
                <SkillIcon :icon="child.Icon" :bullet="student.BulletType"/>
                <div class="related-body">
                <strong>{{ child.Name || text('SkillType',childType) }}</strong>
                <div class="related-meta"><span v-if="unit">{{ unit.Name }} · </span><b>{{ text('SkillType',childType) }}</b>
                  <span v-if="child.Selection==='Self'||child.Selection==='Enemy'"> / <Crosshair :size="14"/>{{ child.Selection==='Self'?'自身':'敌方单位' }}</span>
                  <span v-if="child.Cost?.length"> / 费用 {{ child.Cost[childLv-1] ?? child.Cost[0] }}</span>
                  <small v-if="child.Parameters?.length">Lv.{{ childLv }}</small>
                </div>
                <p v-if="child.Desc" class="multiline skill-description" v-html="htmlDescription(child,childLv)"></p>
                <div class="skill-meta">
                  <span v-if="child.Range"><Crosshair :size="16"/>射程 {{ child.Range.toLocaleString() }}</span>
                  <template v-for="(area,i) in child.Radius" :key="i"><span v-if="area.Type==='Obb' && area.Height" :title="`直线范围长度 ${area.Height}`"><MoveRight :size="16"/>{{ area.Height.toLocaleString() }}</span></template>
                  <span v-if="child.Duration"><Timer :size="16"/>{{ (child.Duration/30).toFixed(2) }}秒</span>
                </div>
                </div>
              </article>
            </details>
            <details v-if="materials(key).length" class="material-details">
              <summary><Package :size="16"/>养成材料列表</summary>
              <div v-for="(row,i) in materials(key)" :key="i" class="material-stage">
                <strong>Lv.{{ i+1 }} → {{ i+2 }}</strong>
                <MaterialRow v-for="(id,j) in row" :key="j" :id="id" :amount="quantities(key)?.[i]?.[j]" />
              </div>
            </details>
          </section>
        </template>
        <template v-else>
          <div class="attribute-sticky">
            <button class="action undo-training" title="撤销上次养成操作" aria-label="撤销上次养成操作" :disabled="!previous" @click="undo"><Undo2 :size="16"/></button>
            <button class="action collapse-stats" :aria-expanded="attributesOpen" @click="attributesOpen=!attributesOpen">
              {{ attributesOpen?'收起属性':'展开属性' }} <component :is="attributesOpen?ChevronUp:ChevronDown" />
            </button>
            <StatSummary v-show="attributesOpen" :panel="panel" :student="student" :before="before" :names="localization.Stat"
              :simulating="!!battle.length" @capture="capture" @restore="snapshot && restore(snapshot)" />
          </div>
          <TrainingTools :student="student" :students="students" :equipment="equipment" :build="build" :panel="panel" :names="localization.Stat" @apply="restore" />
          <BattleEffects :student="student" :students="students" :build="build" :names="localization.Stat" :active="battle" :time="clock" @change="battle=$event" @clock="clock=$event"/>
          <section class="detail-section"><div class="potential-heading"><h2>养成配置</h2>
            <button class="action" @click="applyPreset(false)">重置养成</button>
            <button class="action" @click="applyPreset(true)">满养成</button>
          </div>
            <div class="build-row"><span><GraduationCap :size="18"/>学生等级</span>
              <LevelControl label="学生等级" :value="panel.level" :max="caps.StudentMaxLevel" bounds @change="setBuild('studentLevel',$event,1,caps.StudentMaxLevel)" />
            </div>
            <div class="build-row"><span><Star :size="18"/>星级</span><div class="stars-select student-stars" role="group" aria-label="星级" @pointerleave="hoverStar=0">
              <button v-for="n in 5" :key="n" :disabled="n<rarityMin" :aria-label="`学生${n}星`" :aria-pressed="n===panel.star"
                :class="{lit:n<=(hoverStar||panel.star)}" @pointerenter="hoverStar=$event.pointerType==='mouse' && n>=rarityMin ? n : 0"
                @click="setStars(n);hoverStar=0"><img src="/rank-gold.png" alt=""></button>
            </div></div>
            <div class="build-row">
              <label class="passive-config"><input type="checkbox" :checked="!!panel.passive" @change="setBuild('passive',1-panel.passive,0,1)"><SkillIcon :icon="student.Skills[panel.rank>=2?'WeaponPassive':'Passive']?.Icon" :bullet="student.BulletType"/> {{ text('SkillType',panel.rank>=2?'WeaponPassive':'Passive') }}</label>
              <LevelControl label="被动技能等级" :value="panel.passiveLevel" :max="10" @change="setBuild(skillKey(student.Skills.Passive.Name!),$event,1,10)" />
            </div>
          </section>
          <RememberedDetails name="upgrade-preview" class="stat-info upgrade-preview">
            <summary><TrendingUp :size="18"/>下一档收益预览</summary>
            <div v-if="!upgrades.length">装备、专武与爱用品均已满阶</div>
            <div v-for="upgrade in upgrades" :key="upgrade.name" class="source-row">
              <div class="upgrade-target"><img v-if="upgrade.icon" :src="upgrade.icon" alt=""><Package v-else :size="24"/><div><strong>{{ upgrade.name }}</strong><small v-for="line in upgrade.conditions" :key="line">{{ line }}</small></div></div>
              <div class="upgrade-changes"><span v-for="line in upgrade.changes" :key="line"><ArrowUpRight :size="15"/>{{ line }}</span><span v-if="!upgrade.changes.length">面板属性不变</span></div>
            </div>
          </RememberedDetails>
          <section class="detail-section"><h2>装备</h2><div class="gear-grid">
            <article v-for="{category,index,item,tier,maxTier,lv,max} in panel.slots" :key="category" class="gear-card"><strong>{{ equipmentNames[category] ?? category }}</strong>
              <img v-if="item" :src="image(`equipment/icon/${item.Icon}.webp`)" :alt="item.Name">
              <span v-else class="empty-equipment"><Package :size="28"/></span>
              <b>{{ item?.Name ?? '未装备' }}</b>
              <small v-for="line in contributions(`装备${index+1} · `)" :key="line">{{ line }}</small>
              <LevelControl :label="equipmentNames[category]+'阶级'" prefix="T" :value="tier" :min="0" :max="maxTier" @change="changeTier(index,$event)" />
              <LevelControl v-if="item" class="small-stepper" :label="equipmentNames[category]+'等级'" prefix="Lv." :value="lv" :max="max" @change="setBuild(`gearLv:${index}`,$event,1,max)" />
              <span v-else style="height:30px"></span>
            </article>
          </div></section>
          <section v-if="student.Weapon" class="detail-section weapon-card"><h2>固有武器</h2><div><h3>{{ student.Weapon.Name }}</h3>
            <img v-if="weaponIcon" :src="weaponIcon" :alt="student.Weapon.Name" @load.once="trimWeapon"><span v-else>◆</span>
            <div class="stars-select weapon-stars" @pointerleave="hoverRank=0"><button v-for="n in 4" :key="n" :aria-label="`固有武器${n}星`" :title="panel.rank===n?'卸下':panel.star<5?'升至五星并装备':`固有武器${n}星`" :aria-pressed="n===panel.rank" :class="{lit:n<=(hoverRank||panel.rank)}" @pointerenter="hoverRank=$event.pointerType==='mouse'?n:0" @click="setRank(n);hoverRank=0"><img src="/rank-blue.png" alt=""></button></div>
            <LevelControl v-if="panel.rank" label="固有武器等级" prefix="Lv." :value="panel.weaponLevel" :max="panel.weaponMax" bounds @change="setBuild('weaponLevel',$event,1,panel.weaponMax)" />
            <small v-else>{{ panel.star<5?'学生五星解锁':'未装备' }}</small>
            <div class="skill-meta"><span v-for="line in contributions('固有武器')" :key="line">{{ line }}</span></div>
            <p class="multiline">{{ student.Weapon.Desc }}</p>
          </div></section>
          <section v-if="student.Gear?.Name" class="detail-section"><h2>爱用品</h2><div class="gear"><img :src="image(`gear/full/${student.Id}.webp`)" :alt="student.Gear.Name"><div><h3>{{ student.Gear.Name }}</h3>
            <LevelControl label="爱用品阶级" prefix="T" :value="panel.gear" :min="0" :max="2" @change="setBuild('favorite',$event,0,2)" />
            <p>T1 好感 {{ caps.GearBondReq[0] }} · T2 好感 {{ caps.GearBondReq[1] }}</p>
            <div class="skill-meta"><span v-for="line in contributions('爱用品')" :key="line">{{ line }}</span></div>
            <strong v-if="panel.requirement">模拟中，当前好感未达 {{ panel.requirement }}</strong>
            <p class="multiline">{{ student.Gear.Desc }}</p></div></div></section>
          <section id="student-bonds" tabindex="-1" class="detail-section"><h2>好感等级</h2><div class="alt-builds"><div class="bond-item" v-for="{alt,lv} in panel.bonds" :key="alt.Id"><img :src="image(`student/icon/${alt.Id}.webp`)" alt="">
            <div><strong>{{ alt.Name }}</strong><small><span v-for="line in contributions(`好感 · ${alt.Name}`)" :key="line">{{ line }}</span><template v-if="lv===1">暂无加成</template></small></div>
            <LevelControl bond :label="alt.Name+'好感等级'" :value="lv" :max="caps.BondMaxLevel" @change="setBuild(`bond:${alt.Id}`,$event,1,caps.BondMaxLevel)" />
          </div></div></section>
          <section id="student-potential" tabindex="-1" class="detail-section"><div class="potential-heading"><h2><Sparkles :size="18"/>能力解放</h2><button class="action" @click="setPotential(0)">重置</button><button class="action" :disabled="!panel.potentialUnlocked" @click="setPotential(caps.PotentialMax)">全部满级</button></div>
            <small v-if="!panel.potentialUnlocked">学生达到五星且 Lv.90 后生效</small>
            <div v-for="({key,lv,amount},n) in panel.potential" :key="key" class="attribute-line"><strong>{{ text('Stat',key) }}</strong>
              <LevelControl :label="text('Stat',key)+'解放等级'" :value="lv" :disabled="!panel.potentialUnlocked" :min="0" :max="caps.PotentialMax" @change="setBuild(`potential:${n}`,$event,0,caps.PotentialMax)" />
              <span>+{{ amount.toLocaleString() }}</span></div>
          </section>
        </template>
      </div>
    </div>
  </div>
  <dialog ref="dialog" class="art-dialog" :aria-label="`${student.Name}大图`" @click="($event.target === dialog) && closeArt()" @close="restoreFocus">
    <button class="action" title="关闭大图" @click="closeArt"><X /></button>
    <img :src="artSrc" :alt="student.Name">
  </dialog>
</template>
