<script setup lang="ts">
import { defineAsyncComponent, ref, onUnmounted } from 'vue'
import {
  House, ContactRound, Swords, Trophy, ClipboardCheck, Crosshair,
  Calculator, ChevronLeft, ChevronRight, Menu, X,
} from 'lucide-vue-next'

import { loadAtlasData } from './atlas-data'

const StudentAtlas = defineAsyncComponent(() => {
  // Start data requests alongside the component. The atlas handles errors and retries.
  void loadAtlasData().catch(() => {})
  return import('./StudentAtlas.vue')
})
const atlasVisited = ref(false)
const RaidAtlas = defineAsyncComponent(() => import('./RaidAtlas.vue'))
const backgrounds = Object.values(import.meta.glob<string>(
  './wallpapers/*.webp', { eager: true, import: 'default' }
))
const background = backgrounds[Math.floor(Math.random() * backgrounds.length)]

const groups = [
  [{ path: '/', label: '首页', icon: House }],
  [{ path: '/students', label: '学生图鉴', icon: ContactRound }],
  [
    { path: '/raid', label: '总力战', icon: Swords },
    { path: '/grand-assault', label: '大决战', icon: Trophy },
    { path: '/drill', label: '综合战术测试', icon: ClipboardCheck },
  ],
  [
    { path: '/damage', label: '伤害计算', icon: Crosshair },
    { path: '/score', label: '分数计算', icon: Calculator },
  ],
]
const pages = groups.flat()
const current = ref(pages[0])
const studentRoute = ref(false)
function syncPage() {
  const path = location.hash.slice(1)
  studentRoute.value = path === '/students' || path.startsWith('/students/')
  if (studentRoute.value) atlasVisited.value = true
  current.value = pages.find(page => page.path === path || page.path === '/students' && studentRoute.value
    || page.path === '/raid' && path.startsWith('/raid/')) ?? pages[0]
  document.title = `${current.value.label} | 基沃托斯作战室`
}
syncPage()
window.addEventListener('hashchange', syncPage)
onUnmounted(() => window.removeEventListener('hashchange', syncPage))

const narrow = matchMedia('(max-width: 640px)')
const mobile = ref(narrow.matches)
const drawer = ref(false)
const collapsed = ref(localStorage.getItem('sidebar-collapsed') === 'true')
const headings = ['', 'DATABASE', 'BATTLE', 'TOOLS']
const menu = ref<HTMLButtonElement>()
const toggle = ref<HTMLButtonElement>()
function setDrawer(open: boolean) {
  drawer.value = open
  requestAnimationFrame(() => (open ? toggle : menu).value?.focus())
}
function toggleSidebar() {
  if (mobile.value) return setDrawer(false)
  collapsed.value = !collapsed.value
  localStorage.setItem('sidebar-collapsed', String(collapsed.value))
}
function adaptSidebar() {
  mobile.value = narrow.matches
  drawer.value = false
}
narrow.addEventListener('change', adaptSidebar)
onUnmounted(() => narrow.removeEventListener('change', adaptSidebar))
</script>

<template>
  <img class="wallpaper" :src="background" alt="" decoding="async" :fetchpriority="studentRoute ? 'low' : 'high'">
  <button v-if="mobile" ref="menu" class="menu" title="打开导航" :inert="drawer"
    aria-controls="navigation" :aria-expanded="drawer" @click="setDrawer(true)"><Menu /></button>
  <div v-if="drawer" class="shade" @click="setDrawer(false)"></div>
  <aside :class="{ collapsed: !mobile && collapsed, drawer }" :inert="mobile && !drawer"
    @keydown.esc="mobile && setDrawer(false)">
    <div class="glass">
    <header aria-hidden="true"></header>
    <nav id="navigation" aria-label="主导航">
      <div v-for="(group, index) in groups" :key="group[0].path" class="group">
        <div v-if="index" class="heading"><span>{{ headings[index] }}</span></div>
        <a
          v-for="page in group" :key="page.path"
          :href="'#' + page.path"
          :aria-current="page.path === current.path ? 'page' : undefined"
          :aria-label="page.label"
          :title="!mobile && collapsed ? page.label : undefined"
          @click="mobile && setDrawer(false)"
        >
          <component :is="page.icon" aria-hidden="true" />
          <span>{{ page.label }}</span>
        </a>
      </div>
    </nav>
    </div>
      <button
        ref="toggle" class="toggle"
        aria-controls="navigation"
        :aria-expanded="mobile ? drawer : !collapsed"
        :title="mobile ? '关闭导航' : collapsed ? '展开侧边栏' : '收起侧边栏'"
        @click="toggleSidebar"
      >
        <X v-if="mobile" />
        <ChevronRight v-else-if="collapsed" />
        <ChevronLeft v-else />
      </button>
  </aside>
  <main :aria-label="current.label">
    <StudentAtlas v-if="atlasVisited" v-show="studentRoute" :active="studentRoute" />
    <RaidAtlas v-if="current.path === '/raid'" />
  </main>
</template>
