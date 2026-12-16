<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, reactive, ref, shallowRef, watch } from 'vue'
import { Search, X, SlidersHorizontal, ArrowUp, ArrowDown, Pin, RotateCcw, ChevronDown, ChevronLeft, ChevronRight, Check, Sword, Shield, School, Crosshair, Heart, Sparkles, Ticket, Gift, Star, Flag, Target, Swords, Smile, Meh, Frown, Laugh, SmilePlus } from 'lucide-vue-next'
import { image, positions, equipmentNames, terrainGrades, typeColors, skillText, type Student, type Equipment } from './student-data'
import { ArrowLeftRight } from 'lucide-vue-next'
import { modeGroups, modesOf, studentKey } from './student-modes'

const StudentDetail = defineAsyncComponent(() => import('./StudentDetail.vue'))
const props = defineProps<{ active: boolean }>()
const students = shallowRef<Student[]>([])
const localization = ref<Record<string, Record<string, string>>>({})
const equipment = ref<Equipment[]>([])
const loading = ref(false)
const error = ref(false)
const routeId = ref('')
const query = ref('')
const draft = ref('')
const filtersOpen = ref(false)
const filters = reactive<Record<string, string[]>>({})
const sort = ref('default')
const sortOpen = ref(false)
const sortRoot = ref<HTMLElement>()
const sortOptions = [
  { value: 'default', label: '默认排序' }, { value: 'name', label: '姓名' },
  { value: 'stars', label: '初始星级' }, { value: 'cost', label: 'EX 技能费用' },
]
function closeSort(event: PointerEvent) {
  if (!sortRoot.value?.contains(event.target as Node)) sortOpen.value = false
}
async function sortKeys(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    sortOpen.value = false
    sortRoot.value?.querySelector<HTMLButtonElement>('.sort-trigger')?.focus()
    return
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  sortOpen.value = true
  await nextTick()
  const options = Array.from(sortRoot.value?.querySelectorAll<HTMLButtonElement>('[role=option]') ?? [])
  const index = options.indexOf(document.activeElement as HTMLButtonElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
    : (index + (event.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length
  options[next]?.focus()
}
function chooseSort(value: string) {
  sort.value = value
  sortOpen.value = false
  sortRoot.value?.querySelector<HTMLButtonElement>('.sort-trigger')?.focus()
}
onMounted(() => document.addEventListener('pointerdown', closeSort))
onUnmounted(() => document.removeEventListener('pointerdown', closeSort))
const descending = ref(true)
const onlyPinned = ref(false)
const favorites = ref<number[]>([])
const storageError = ref('')
try {
  const stored: unknown = JSON.parse(localStorage.getItem('student-pins') ?? '[]')
  if (Array.isArray(stored)) favorites.value = [...new Set(stored.filter((id): id is number => Number.isInteger(id)).map(studentKey))]
} catch { storageError.value = '收藏记录无法读取，仍可在本次浏览中收藏。' }
function pin(id: number) {
  id=studentKey(id)
  favorites.value = favorites.value.includes(id) ? favorites.value.filter(x => x !== id) : [...favorites.value, id]
  try { localStorage.setItem('student-pins', JSON.stringify(favorites.value)) }
  catch { storageError.value = '收藏暂时无法保存，关闭网页后可能丢失。' }
}
async function load() {
  if (loading.value || students.value.length) return
  loading.value = true
  error.value = false
  try {
    const [s, l, e] = await Promise.all([
      import('../data/cn/students.min.json'),
      import('../data/cn/localization.min.json'),
      import('../data/cn/equipment.min.json'),
    ])
    students.value = Object.values(s.default) as Student[]
    localization.value = l.default as unknown as Record<string, Record<string, string>>
    equipment.value = Object.values(e.default) as Equipment[]
  } catch { error.value = true }
  finally { loading.value = false }
}
watch(() => props.active, active => { if (active) load() }, { immediate: true })
let listScroll = 0
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
const compact = ref(window.matchMedia('(max-width: 640px)').matches)
const viewport = window.matchMedia('(max-width: 640px)')
function syncViewport() { compact.value = viewport.matches }
const preferred=reactive<Record<number,number>>({})
for(const group of modeGroups) {
  try { preferred[group[0]]=Number(localStorage.getItem(`atlas-mode:${group[0]}`)) } catch {}
}
const recent=ref(0)
function syncRoute() {
  const previous = routeId.value
  routeId.value = location.hash.match(/^#\/students\/([^/]+)$/)?.[1] ?? ''
  const id=Number(routeId.value)
  if(modesOf(id)) {
    preferred[studentKey(id)]=id
    try { localStorage.setItem(`atlas-mode:${studentKey(id)}`,String(id)) } catch {}
  }
  if (previous && id && studentKey(Number(previous))===studentKey(id)) return
  if (!routeId.value && previous) {
    recent.value=studentKey(Number(previous))
    nextTick(() => window.scrollTo(0, listScroll))
  }
  else if (routeId.value !== previous) nextTick(() => window.scrollTo(0, 0))
}
syncRoute()
onMounted(() => {
  window.addEventListener('hashchange', syncRoute)
  viewport.addEventListener('change', syncViewport)
})
onUnmounted(() => {
  window.removeEventListener('hashchange', syncRoute)
  viewport.removeEventListener('change', syncViewport)
})
function openStudent() {
  listScroll = window.scrollY
}
function back() {
  location.hash = '/students'
}
function navigateStudent(id:number) { location.hash = `/students/${id}` }
const totalStudents=computed(()=>new Set(students.value.map(s=>studentKey(s.Id))).size)
const selected = computed(() => students.value.find(s => String(s.Id) === routeId.value))
function text(group: string, key: unknown) { return localization.value[group]?.[String(key)] ?? String(key ?? '') }
function value(s: Student, key: string) {
  if (key === 'IsLimited') return String(s.IsLimited?.[2] ?? 0)
  return String(s[key] ?? '')
}
const definitions = [
  ['School', '学园'],
  ['BulletType', '攻击属性'], ['ArmorType', '防御属性'], ['WeaponType', '武器类型'],
  ['IsLimited', '获取方式'], ['TacticRole', '战术类别'],
  ['StarGrade', '星级'], ['SquadType', '战略定位'],
  ['Position', '站位'],
  ['StreetBattleAdaptation', '市街适应性'],
  ['OutdoorBattleAdaptation', '室外适应性'], ['IndoorBattleAdaptation', '室内适应性'],
] as const
const weaponNames: Record<string, string> = { AR: '突击步枪', SMG: '冲锋枪', SR: '狙击步枪', SG: '霰弹枪', MG: '机枪', HG: '手枪', GL: '榴弹发射器', RL: '火箭发射器', RG: '轨道炮', FT: '喷火器', MT: '迫击炮' }
const filterImages = import.meta.glob<string>('../筛选/**/*.{png,svg}', { eager: true, import: 'default' })
function terrainImage(key: string) {
  return filterImages[`../筛选/地形/Terrain_${key.replace('BattleAdaptation', '')}.png`]
}
function filterImage(key: string, option: string) {
  if (key === 'School') return option === 'Sakugawa' ? undefined : filterImages[`../筛选/学园/${option}.png`]
  if (key.endsWith('Adaptation')) return filterImages[`../筛选/适应性/Adaptresult${option}.png`]
  const names: Record<string, Record<string, string>> = {
    BulletType: { Explosion: '攻击属性-爆发', Pierce: '攻击属性-贯穿', Mystic: '攻击属性-神秘', Sonic: '攻击属性-振动', Chemical: '攻击属性-分解' },
    ArmorType: { LightArmor: '防御属性-轻装甲', HeavyArmor: '防御属性-重装甲', Unarmed: '防御属性-特殊装甲', ElasticArmor: '防御属性-弹力装甲', CompositeArmor: '防御属性-复合装甲' },
    TacticRole: { DamageDealer: '战术类别-输出', Tanker: '战术类别-坦克', Healer: '战术类别-治疗', Supporter: '战术类别-辅助', Vehicle: '战术类别-TS' },
    IsLimited: { '0': '获取方式-常规招募', '1': '获取方式-限定招募' },
    StarGrade: { '1': '星级-1', '2': '星级-2', '3': '星级-3' },
  }
  const name = names[key]?.[option]
  return name ? filterImages[`../筛选/符号/${name}.svg`] : undefined
}
const gradeColors = ['#c34b51', '#be653e', '#8b7800', '#458a44', '#00836b', '#007eac']
function optionColor(key: string, option: string) {
  return key.endsWith('Adaptation') ? gradeColors[Number(option)] : typeColors[option]
}
function optionIcon(key: string, option: string) {
  if (key.endsWith('Adaptation')) return [Frown, Meh, Smile, SmilePlus, Laugh, Laugh][Number(option)] ?? Smile
  if (key === 'BulletType') return Sword
  if (key === 'ArmorType') return Shield
  if (key === 'School') return School
  if (key === 'WeaponType') return Crosshair
  if (key === 'IsLimited') return option === '2' ? Gift : Ticket
  if (key === 'Position') return Flag
  if (key === 'SquadType') return option === 'Main' ? Swords : Sparkles
  return option === 'Healer' ? Heart : option === 'Tank' ? Shield : option === 'DamageDealer' ? Target : Sparkles
}
function label(key: string, v: string) {
  if (key.endsWith('Adaptation')) return terrainGrades[Number(v)] ?? v
  if (key === 'StarGrade') return `${v} 星`
  if (key === 'Position') return positions[v] ?? v
  if (key === 'WeaponType') return `${v} · ${weaponNames[v] ?? v}`
  if (key === 'IsLimited') return v === '0' ? '常规招募' : text('IsLimitedFilter', v) || v
  return text(key, v)
}
const attributeOrder: Record<string, string[]> = {
  BulletType: ['Explosion', 'Pierce', 'Mystic', 'Sonic', 'Chemical'],
  ArmorType: ['LightArmor', 'HeavyArmor', 'Unarmed', 'ElasticArmor', 'CompositeArmor'],
  School: ['Abydos', 'Millennium', 'Trinity', 'Gehenna', 'Arius', 'SRT', 'Shanhaijing', 'Hyakkiyako', 'Valkyrie', 'Highlander', 'RedWinter', 'WildHunt', 'Odyssey', 'Tokiwadai', 'Sakugawa', 'ETC', 'Other'],
  Position: ['Front', 'Middle', 'Back'],
}
const fields = computed(() => definitions.map(([key, title]) => {
  let options = [...new Set(students.value.map(s => value(s, key)))]
  if (key === 'School' && options.includes('ETC')) options = options.filter(v => v !== 'Other')
  if (key === 'School' && !options.includes('ETC')) options.push('Other')
  const order = attributeOrder[key]
  const rank = (v: string) => order?.includes(v) ? order.indexOf(v) : Infinity
  return { key, title, options: options.sort(order ? (a, b) => rank(a) - rank(b) : undefined) }
}))
function toggle(key: string, v: string) {
  const values = filters[key] ?? []
  filters[key] = values.includes(v) ? values.filter(x => x !== v) : [...values, v]
}
const chips = computed(() => fields.value.flatMap(f => (filters[f.key] ?? []).map(v => ({ key: f.key, value: v, title: `${f.title} · ${label(f.key, v)}` }))))
function clearFilters() { for (const key in filters) delete filters[key] }
function reset() { clearFilters(); query.value = ''; draft.value = ''; onlyPinned.value = false }
function submit() { query.value = draft.value.trim() }
const results = computed(() => {
  const search = query.value.toLocaleLowerCase()
  const matches = students.value.filter(s =>
    (!onlyPinned.value || favorites.value.includes(studentKey(s.Id))) &&
    (!search || [s.Name, text('School', s.School), text('Club', s.Club)].some(v => v.toLocaleLowerCase().includes(search))) &&
    fields.value.every(f => !filters[f.key]?.length || filters[f.key].includes(value(s, f.key))),
  )
  const unique=new Map<number,Student>()
  for(const s of matches) {
    const key=studentKey(s.Id)
    if(!unique.has(key)||preferred[key]===s.Id) unique.set(key,s)
  }
  const list=Array.from(unique.values())
  return list.sort((a, b) => {
    let order = a.DefaultOrder - b.DefaultOrder
    if (sort.value === 'name') order = a.Name.localeCompare(b.Name, 'zh-CN')
    if (sort.value === 'stars') order = a.StarGrade - b.StarGrade
    if (sort.value === 'cost') order = (a.Skills.Ex?.Cost?.[0] ?? 0) - (b.Skills.Ex?.Cost?.[0] ?? 0)
    return (order || a.Id - b.Id) * (descending.value ? -1 : 1)
  })
})
function imageError(event: Event) { (event.target as HTMLImageElement).classList.add('failed') }

const pagerStage = ref<HTMLElement>()
const page = ref(1)
const jumpPage = ref<number | string>(1)
const columns = ref(1)
const rows = ref(1)
const capacity = computed(() => columns.value * rows.value)
const pageCount = computed(() => Math.max(1, Math.ceil(results.value.length / capacity.value)))
const pageStudents = computed(() => results.value.slice((page.value - 1) * capacity.value, page.value * capacity.value))
const pageNumbers = computed(() => {
  const numbers = new Set([1, pageCount.value, page.value - 1, page.value, page.value + 1])
  const sorted = [...numbers].filter(n => n >= 1 && n <= pageCount.value).sort((a, b) => a - b)
  return sorted.flatMap((n, i) => i && n - sorted[i - 1]! > 1 ? ['gap-' + n, n] : [n])
})
function resizePages() {
  const stage = pagerStage.value
  if (!stage || !props.active || routeId.value) return
  const firstIndex = (page.value - 1) * capacity.value
  const rect = stage.getBoundingClientRect()
  stage.style.setProperty('--arrow-left', `${rect.left}px`)
  stage.style.setProperty('--arrow-right', `${window.innerWidth - rect.right}px`)
  const nextColumns = rect.width >= 1020 ? 6 : Math.max(1, Math.floor((rect.width - 88 + 14) / 194))
  const nextRows = nextColumns === 6 && window.innerHeight >= 600 ? 2
    : window.innerHeight - rect.top - window.scrollY >= 754 ? 2 : 1
  if (nextColumns !== columns.value || nextRows !== rows.value) {
    columns.value = nextColumns
    rows.value = nextRows
    page.value = Math.min(pageCount.value, Math.floor(firstIndex / capacity.value) + 1)
  }
}
function goToPage(target: number) {
  if (!Number.isInteger(target)) { jumpPage.value = page.value; return }
  page.value = Math.max(1, Math.min(pageCount.value, target))
  jumpPage.value = page.value
  nextTick(() => {
    if (pagerStage.value && pagerStage.value.getBoundingClientRect().top < 0)
      pagerStage.value.scrollIntoView({ block: 'start' })
  })
}
watch(page, n => { jumpPage.value = n })
watch([query, sort, descending, onlyPinned, filters], () => { page.value = 1 }, { deep: true })
watch(pageCount, count => { page.value = Math.min(page.value, count) })
let sizeObserver: ResizeObserver | undefined
watch(pagerStage, stage => {
  sizeObserver?.disconnect()
  if (stage) {
    sizeObserver = new ResizeObserver(resizePages)
    sizeObserver.observe(stage)
    resizePages()
  }
}, { flush: 'post' })
watch([() => props.active, filtersOpen, chips, routeId], () => nextTick(resizePages))
onMounted(() => window.addEventListener('resize', resizePages))
onUnmounted(() => { sizeObserver?.disconnect(); window.removeEventListener('resize', resizePages) })
</script>

<template>
  <section class="atlas">
    <div v-if="error" class="empty" role="alert"><p>学生资料加载失败</p><button class="action" @click="load"><RotateCcw />重试</button></div>
    <div v-else-if="loading" class="student-grid" aria-label="正在加载学生资料" aria-busy="true">
      <div v-for="n in 18" :key="n" class="skeleton"></div>
    </div>
    <template v-else-if="routeId">
      <StudentDetail v-if="selected" :key="studentKey(selected.Id)" :student="selected" :students="students"
        :localization="localization" :equipment="equipment" :pinned="favorites.includes(studentKey(selected.Id))" :filter-image="filterImage"
        :detail-list="results" @pin="pin(selected.Id)" @back="back" @navigate="navigateStudent" />
      <div v-else class="empty"><p>抱歉老师，暂未查找到这名学生</p><a class="action" href="#/students">返回图鉴</a></div>
    </template>
    <template v-else>
      <div class="atlas-top">
        <div class="atlas-title"><h1>学生图鉴</h1><span>{{ results.length }} / {{ totalStudents }}</span></div>
        <form class="student-search" role="search" @submit.prevent="submit">
          <input v-model="draft" aria-label="搜索学生、学园或社团" placeholder="搜索学生、学园、社团">
          <button v-if="draft" type="button" title="清空搜索" @click="draft = ''; query = ''"><X /></button>
          <button type="submit" title="搜索"><Search /></button>
        </form>
      </div>
      <div class="atlas-tools">
        <button class="action" :aria-expanded="filtersOpen" aria-controls="student-filters" @click="filtersOpen = !filtersOpen"><SlidersHorizontal />筛选<span v-if="chips.length">{{ chips.length }}</span><ChevronDown /></button>
        <button class="action" :aria-pressed="onlyPinned" @click="onlyPinned = !onlyPinned"><Pin :fill="onlyPinned ? 'currentColor' : 'none'" />只看收藏</button>
        <div class="sort-tools">
          <div ref="sortRoot" class="sort-picker" @keydown="sortKeys" @focusout="event => { if (!sortRoot?.contains(event.relatedTarget as Node)) sortOpen = false }">
            <button class="action sort-trigger" aria-label="学生排序" aria-haspopup="listbox" :aria-expanded="sortOpen" aria-controls="sort-options" @click="sortOpen = !sortOpen">
              <span>{{ sortOptions.find(o => o.value === sort)?.label }}</span><ChevronDown :class="{ rotated: sortOpen }" />
            </button>
            <Transition name="sort-pop">
              <div v-if="sortOpen" id="sort-options" class="sort-menu" role="listbox" aria-label="学生排序">
                <button v-for="option in sortOptions" :key="option.value" role="option" :aria-selected="sort === option.value" :title="option.value === 'cost' ? '按 EX 技能初始等级的费用排序' : undefined" @click="chooseSort(option.value)">
                  <span>{{ option.label }}</span><Check v-if="sort === option.value" />
                </button>
              </div>
            </Transition>
          </div>
          <button class="action icon-only" :aria-label="descending ? '当前降序，点击切换升序' : '当前升序，点击切换降序'" :title="descending ? '当前降序，点击切换升序' : '当前升序，点击切换降序'" @click="descending = !descending"><component :is="descending ? ArrowDown : ArrowUp" /></button>
        </div>
      </div>
      <div class="filter-fold" :class="{ expanded: filtersOpen }" :inert="!filtersOpen" id="student-filters">
      <div class="filter-clip">
      <div class="filters">
        <div class="filter-footer">
          <span role="status">匹配 <strong>{{ results.length }}</strong> 名学生</span>
          <div><button class="action" @click="reset"><RotateCcw />重置</button><button class="action" @click="filtersOpen = false"><ChevronDown class="rotated" />收起</button></div>
        </div>
        <details v-for="field in fields" :key="field.key" :data-field="field.key" :open="!compact">
          <summary><img v-if="terrainImage(field.key)" class="terrain-icon" :src="terrainImage(field.key)" alt="">{{ field.title }}<span v-if="filters[field.key]?.length">{{ filters[field.key].length }}</span></summary>
          <div class="filter-options">
            <label v-for="option in field.options" :key="option" :style="{ '--option-color': optionColor(field.key, option) }">
              <input type="checkbox" :checked="filters[field.key]?.includes(option) ?? false" @change="toggle(field.key, option)">
              <span v-if="field.key === 'StarGrade'" class="filter-stars" :aria-label="label(field.key, option)"><img class="star-asset" :src="filterImage(field.key, option)" alt=""></span>
              <template v-else>
                <span v-if="field.key !== 'Position'" class="filter-icon" :class="{ 'color-icon': optionColor(field.key, option), 'native-asset': filterImage(field.key, option), 'monochrome-asset': ['School', 'TacticRole', 'IsLimited'].includes(field.key) }"><img v-if="filterImage(field.key, option)" :src="filterImage(field.key, option)" alt=""><component v-else :is="optionIcon(field.key, option)" /></span>
                <span>{{ label(field.key, option) }}</span>
              </template>
            </label>
          </div>
        </details>
      </div>
      </div>
      </div>
      <p v-if="storageError" role="status">{{ storageError }}</p>
      <div v-if="!results.length" class="empty" role="status"><p>抱歉老师，暂未查找到这名学生</p><button class="action" @click="reset"><RotateCcw />重置条件</button></div>
      <div v-else ref="pagerStage" class="atlas-pages">
        <span class="page-arrow previous" :tabindex="page === 1 ? 0 : undefined" :data-disabled="page === 1" :aria-label="page === 1 ? '抱歉老师，没有更多了哦' : undefined">
          <button class="action" :disabled="page === 1" aria-label="上一页" @click="goToPage(page - 1)"><ChevronLeft /></button>
          <span v-if="page === 1" class="page-tooltip" role="tooltip">抱歉老师，没有更多了哦</span>
        </span>
        <Transition name="turn" mode="out-in">
        <div :key="`${page}-${capacity}`" class="student-grid paged-grid" :class="{ 'desktop-grid': columns === 6 }" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 180px))`, gridTemplateRows: `repeat(${rows}, var(--card-height))` }">
        <article v-for="s in pageStudents" :key="s.Id" class="student-card" :class="{recent:recent===studentKey(s.Id)}" @animationend.self="recent=0">
          <span v-if="modesOf(s.Id)" class="mode-badge" title="双模式"><ArrowLeftRight :size="16"/></span>
          <a :href="`#/students/${s.Id}`" :aria-label="`查看${s.Name}的资料`" @click="openStudent">
            <div class="student-photo"><img :src="image(`student/collection/${s.Id}.webp`)" alt="" loading="lazy" @error="imageError"><span class="stars" :aria-label="`${s.StarGrade} 星`"><img v-for="n in s.StarGrade" :key="n" src="/rank-gold.png" alt=""></span></div>
            <div class="student-info"><h2>{{ s.Name }}</h2><div class="student-types"><span :style="{ color: typeColors[s.BulletType] }" :title="`攻击属性 · ${text('BulletType', s.BulletType)}`">{{ text('BulletType', s.BulletType) }}</span><span :style="{ color: typeColors[s.ArmorType] }" :title="`防御属性 · ${text('ArmorType', s.ArmorType)}`">{{ text('ArmorType', s.ArmorType) }}</span></div></div>
          </a>
          <button class="pin" :class="{ pinned: favorites.includes(studentKey(s.Id)) }" :aria-pressed="favorites.includes(studentKey(s.Id))" :title="`${favorites.includes(studentKey(s.Id)) ? '取消收藏' : '收藏'}${s.Name}`" @click="pin(s.Id)"><Pin :fill="favorites.includes(studentKey(s.Id)) ? 'currentColor' : 'none'" /></button>
        </article>
        </div>
        </Transition>
        <span class="page-arrow next" :tabindex="page === pageCount ? 0 : undefined" :data-disabled="page === pageCount" :aria-label="page === pageCount ? '抱歉老师，没有更多了哦' : undefined">
          <button class="action" :disabled="page === pageCount" aria-label="下一页" @click="goToPage(page + 1)"><ChevronRight /></button>
          <span v-if="page === pageCount" class="page-tooltip" role="tooltip">抱歉老师，没有更多了哦</span>
        </span>
      </div>
      <nav v-if="results.length" class="atlas-pagination" aria-label="学生图鉴分页">
        <span class="page-summary" role="status">共 {{ results.length }} 人 · 第 {{ page }} / {{ pageCount }} 页</span>
        <div class="page-numbers">
          <template v-for="n in pageNumbers" :key="n">
            <span v-if="typeof n === 'string'" class="page-gap">…</span>
            <button v-else class="action" :aria-current="n === page ? 'page' : undefined" :aria-label="`第 ${n} 页`" @click="goToPage(n)">{{ n }}</button>
          </template>
        </div>
        <form class="page-jump" @submit.prevent="goToPage(Number(jumpPage))">
          <label for="atlas-page">前往</label>
          <input id="atlas-page" v-model="jumpPage" type="number" min="1" :max="pageCount" step="1" required aria-label="跳转页码">
          <button class="action" type="submit" title="跳转到指定页" aria-label="跳转到指定页"><ChevronRight /></button>
        </form>
      </nav>
    </template>
  </section>
</template>
